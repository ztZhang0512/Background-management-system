/**
  实体管理控制器，负责管理系统实体元数据（SysEntity）与字段元数据（SysAttribute），包括：
  - 查询实体列表与单个实体详情
  - 创建实体并在数据库中生成对应数据表
  - 更新实体元数据与表字段（支持新增、删除、编辑字段）
  - 删除实体（在校验外键依赖通过后 DROP 表，并标记元数据为已删除）
  - 将数据库表结构同步到 SysAttribute（单表同步与批量同步）
*/


const { v4: uuidv4 } = require('../../utils/uuid');
// 引入数据库模型集合及 Sequelize 实例
const db = require('../../models');
// Sequelize 工具：QueryTypes 用于原生查询类型，Op 用于构建查询条件
const { QueryTypes, Op } = require('sequelize');

/**
  辅助函数：同步单个实体的表结构到 SysAttribute 元数据表
  - 从数据库读取表结构与列注释
  - 将数据库列映射为系统属性（创建新属性 / 更新已存在属性 / 将不再存在的属性标记为已删除）
  @param {string} entityId - SysEntity 元数据记录的 ID
  @param {string|null} userId - 执行同步的用户 ID（用于创建/修改记录的审计字段）
  @throws 当实体或对应数据库表不存在时抛出错误
 */
async function syncEntityStructure(entityId, userId) {
  const ent = await db.SysEntity.findByPk(entityId);
  if (!ent) throw new Error(`Entity ${entityId} not found`);

  // 实体对应的数据库表名（优先使用 entity_code/表名字段）
  const tableName = ent.entity_code;
  const queryInterface = db.sequelize.getQueryInterface();

  // 从数据库获取表结构描述（包含每列的类型、是否允许 NULL、是否主键等信息）
  let tableDesc;
  try {
  tableDesc = await queryInterface.describeTable(tableName);
  } catch (error) {
  // 表在数据库中不存在，抛出错误以便调用方处理
  throw new Error(`Table ${tableName} does not exist in DB`);
  }

  // 从 information_schema 中读取列注释（用于把中文注释同步到 display_name）
  const dbName = db.sequelize.config.database; // 从 Sequelize 配置获取数据库名
  const columnComments = await db.sequelize.query(
  `SELECT COLUMN_NAME, COLUMN_COMMENT FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = :dbName AND TABLE_NAME = :tableName`,
  { 
    replacements: { dbName, tableName },
    type: QueryTypes.SELECT 
  }
  );

  // 打印当前同步的表与读取到的注释数量
  // console.log(`[Sync] Syncing entity: ${tableName}, DB: ${dbName}, Found comments: ${columnComments?.length}`);

  // 将列注释转换为以列名为键的映射，便于快速查找
  const commentMap = {};
  if (columnComments) {
    columnComments.forEach(c => {
      if (c.COLUMN_COMMENT) {
       commentMap[c.COLUMN_NAME] = c.COLUMN_COMMENT;
      }
    });
  }

  // 获取当前元数据中已存在的属性，不区分是否删除，并构建以 attribute_name 为键的映射
  const existingAttrs = await db.SysAttribute.findAll({ where: { entity_id: entityId } });
  const existingMap = {};
  existingAttrs.forEach(a => existingMap[a.attribute_name] = a);

  // 数据库中实际存在的列名列表
  const dbColumns = Object.keys(tableDesc);

  // 遍历数据库列，进行映射：存在则更新元数据，不存在则创建新属性
  for (const colName of dbColumns) {
  const colDef = tableDesc[colName];
  // 依据数据库列类型进行简单的类型映射到系统定义类型
  let sysType = 'String';
  let length = 0;

  // 简单启发式映射：根据列类型包含关键字判断目标类型
  const dbType = colDef.type.toUpperCase(); // 例如 "VARCHAR(255)"
    
  if (dbType.includes('INT')) {
    sysType = 'Integer';
    if (dbType.includes('TINYINT(1)')) sysType = 'Boolean';
  } else if (dbType.includes('CHAR')) {
    sysType = 'String';
    const match = dbType.match(/\((\d+)\)/);
    if (match) length = parseInt(match[1]);
  } else if (dbType.includes('TEXT')) {
    sysType = 'Text';
    if (dbType.includes('LONG')) sysType = 'LongText';
  } else if (dbType.includes('DATE') || dbType.includes('TIME')) {
    sysType = 'DateTime';
  } else if (dbType.includes('DECIMAL') || dbType.includes('FLOAT') || dbType.includes('DOUBLE')) {
    sysType = 'Decimal';
  }

  if (existingMap[colName]) {
    // 数据库列在元数据中已存在：对比类型/长度/显示名，必要时更新元数据
    const attr = existingMap[colName];
    let changed = false;

    // 仅在类型或长度变化时更新
    if (attr.type !== sysType || (length > 0 && attr.length !== length)) {
      attr.type = sysType;
      if (length > 0) attr.length = length;
      changed = true;
    }
        
    // 如果数据库列有注释且与当前 display_name 不同，则同步为 display_name
    const comment = commentMap[colName];
    if (comment && comment !== attr.display_name) {
      attr.display_name = comment;
      changed = true;
    }

    if (changed) {
      attr.modify_time = new Date();
      await attr.save();
    }
        
    // 标记已处理，避免后续被误判为需要删除的元数据
    delete existingMap[colName];
  } else {
    // 数据库列在元数据中不存在，创建新的属性记录（使用列注释作为 display_name，当注释缺失时回退为列名）
    const comment = commentMap[colName] || colName;
    await db.SysAttribute.create({
      id: uuidv4(),
      entity_id: entityId,
      attribute_name: colName,
      display_name: comment, // 优先使用列注释作为中文名
      type: sysType,
      length: length,
      is_nullable: colDef.allowNull ? 1 : 0,
      is_searchable: 0,
      is_primary: colDef.primaryKey ? 1 : 0,
      create_user_id: userId,
      create_time: new Date(),
      is_del: 0
    });
  }
  }

  // 处理删除：元数据中存在但数据库表已不存在的列，软删除这些属性记录
  for (const key in existingMap) {
    const attr = existingMap[key];
    if (attr.is_del === 0) {
    attr.is_del = 1; // 标记为已删除
    attr.modify_time = new Date();
    await attr.save();
    }
  }
}

// 实体管理控制器（最小可工作实现）
// 实体控制器导出方法,每个方法均为异步 Express 风格处理函数，接收 `req, res`。

module.exports = {
  /**
    查询实体列表
    - 支持根据关键字 `q` 在 `entity_code`、`entity_name`、`description` 中模糊搜索
    - 只返回未被逻辑删除的记录
  */
  async list(req, res) {
    try {
      const { q } = req.body || {};
      const where = { is_del: 0 };
      if (q) {
        where[Op.or] = [
          { entity_code: { [Op.like]: `%${q}%` } },
          { entity_name: { [Op.like]: `%${q}%` } },
          { description: { [Op.like]: `%${q}%` } },
        ];
      }
      const entities = await db.SysEntity.findAll({ 
        where,
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        order: [['create_time', 'DESC']],
      });
      res.json({ code: 0, data: entities });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },
  /**
    获取单个实体及其字段列表
    - 输入：`id`（实体 ID）
    - 输出：entity 元数据 + attributes 列表（按 sort_order、create_time 排序）
  */
  async get(req, res) {
    try {
      const { id } = req.body;
      const ent = await db.SysEntity.findByPk(id, {
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] }
      });
      if (!ent) return res.status(404).json({ code: 404, message: 'not found' });
      const attrs = await db.SysAttribute.findAll({ 
        where: { entity_id: id, is_del: 0 },
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        order: [['sort_order', 'ASC'], ['create_time', 'ASC']],
      });
      res.json({ code: 0, data: { entity: ent, attributes: attrs } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },
  /**
    创建实体并在数据库中生成对应表
    - 必填：`entity_code`（英文表名/实体编码）、`description`（中文描述）
    - 在 SysEntity 表中创建一条记录，并以 `entity_code` 作为数据库表名生成包含标准审计字段的表
  */
  async create(req, res) {
    const t = await db.sequelize.transaction();
    try {
      // 字段映射：entity_code=实体英文名，description=实体中文名
      const { entity_code, description } = req.body;
      if (!entity_code) return res.status(400).json({ code: 400, message: '实体英文名(entity_code) required' });
      if (!description) return res.status(400).json({ code: 400, message: '实体中文名(description) required' });

      // 使用entity_code作为表名（英文名）
      const tableName = entity_code.toLowerCase().replace(/[^a-z0-9_]/g, '_');

      // 检查重复（通过table_name或entity_code）
      const exist = await db.SysEntity.findOne({ 
        where: { 
          [Op.or]: [
            { table_name: tableName },
            { entity_code: entity_code },
          ],
          is_del: 0 
        } 
      });
      if (exist) return res.status(400).json({ code: 400, message: '实体英文名已存在' });

      const id = uuidv4();
      // entity_code=实体英文名，description=实体中文名，table_name=表名（使用英文名）
      const userId = req.user ? req.user.id : null;
      await db.SysEntity.create({ 
        id, 
        entity_code: entity_code, // 实体英文名
        description: description, // 实体中文名
        entity_name: description, // 兼容字段，也存储中文名
        table_name: tableName, // 表名
        create_user_id: userId,
        create_time: new Date(),
        is_del: 0
      }, { transaction: t });

      // 生成 CREATE TABLE SQL（包含 id, create_time, is_del 及其他审计字段）
      const parts = [];
      parts.push('`id` varchar(36) NOT NULL');
      parts.push('`create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP');
      parts.push('`create_user_id` varchar(36) NULL');
      parts.push('`modify_time` datetime NULL');
      parts.push('`modify_user_id` varchar(36) NULL');
      parts.push('`is_del` tinyint(1) NOT NULL DEFAULT 0');
      parts.push('PRIMARY KEY (`id`)');

      const createSql = `CREATE TABLE IF NOT EXISTS \`${tableName}\` (${parts.join(',')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;

      // 在事务中执行建表语句
      await db.sequelize.query(createSql, { transaction: t });

      await t.commit();
      res.json({ code: 0, message: 'created', data: { id } });
    } catch (err) {
      await t.rollback();
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },
  /**
    更新实体元数据与表字段
    - 支持：修改实体中文名（description）、新增字段（attributesAdd）、删除字段（attributesRemove）、编辑字段显示名（attributesEdit）
    - 对于字段编辑，仅同步 `display_name` 到列注释，避免不必要地替换列定义（尽量保持原列定义的默认/额外属性）
  */
  async update(req, res) {
    const t = await db.sequelize.transaction();
    try {
      const { id, description, attributesAdd = [], attributesRemove = [], attributesEdit = [] } = req.body;
      const ent = await db.SysEntity.findByPk(id);
      if (!ent) return res.status(404).json({ code: 404, message: 'not found' });

      const tableName = ent.table_name || ent.entity_code || ent.description;

      // 更新元数据（只能修改中文名）
      if (description !== undefined) {
        await ent.update({ description, entity_name: description }, { transaction: t });
        const commentSql = `ALTER TABLE \`${tableName}\` COMMENT = '${description}';`;
        await db.sequelize.query(commentSql, { transaction: t });
      }

      // 处理删除字段：在元数据中标记为已删除并从真实表中 DROP COLUMN
      for (const attrName of attributesRemove) {
        // mark attribute as deleted
        await db.SysAttribute.update(
          { is_del: 1 }, 
          { where: { entity_id: id, attribute_name: attrName }, transaction: t }
        );
        const dropSql = `ALTER TABLE \`${tableName}\` DROP COLUMN \`${attrName}\`;`;
        await db.sequelize.query(dropSql, { transaction: t });
      }

      // 编辑字段（仅允许修改中文显示名 display_name）
      for (const edit of attributesEdit) {
        const { attribute_name, display_name } = edit;
        if (!attribute_name) continue;
        
        await db.SysAttribute.update(
          { display_name }, 
          { where: { entity_id: id, attribute_name }, transaction: t }
        );

        // 同步到数据库列注释
        // 1. 从数据库获取当前列定义，确保在修改 COMMENT 时不破坏原有的列属性
        const dbName = db.sequelize.config.database;
        const [colInfo] = await db.sequelize.query(
          `SELECT COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = :dbName AND TABLE_NAME = :tableName AND COLUMN_NAME = :colName LIMIT 1`,
          { replacements: { dbName, tableName, colName: attribute_name }, type: QueryTypes.SELECT, transaction: t }
        );

        if (colInfo) {
           // 根据 information_schema 中当前列定义，构造不破坏类型的 MODIFY 语句，仅为列追加 COMMENT
           let modifySql = `ALTER TABLE \`${tableName}\` MODIFY COLUMN \`${attribute_name}\` ${colInfo.COLUMN_TYPE}`;
           
           // 处理可空性
           if (colInfo.IS_NULLABLE === 'NO') modifySql += ' NOT NULL';
           else modifySql += ' NULL';
           
           // 尝试保留额外属性
           if (colInfo.EXTRA) modifySql += ` ${colInfo.EXTRA}`;
           
           // 最终追加 COMMENT（用于同步中文显示名）
           modifySql += ` COMMENT '${display_name}'`;

           try {
             // 在事务内执行 COMMENT 更新；若失败则记录警告但不中断整个更新流程
             await db.sequelize.query(modifySql, { transaction: t });
           } catch (e) {
             console.warn(`Failed to update comment for ${attribute_name}: ${e.message}`);
           }
        }
      }

      // 新增字段：在元数据中创建属性记录并向真实表中添加列，包含中文注释
      for (const a of attributesAdd) {
        const attributeName = a.attribute_name || a.column_name;
        const displayName = a.display_name || a.attr_name || a.name;
        const fieldType = a.type || a.data_type || 'VARCHAR';
        let length = a.length;
        
        // 根据字段类型处理长度
        if (fieldType === 'INT' || fieldType === 'TINYINT' || fieldType === 'BIGINT') {
          length = null; // INT类型不需要长度
        } else if (fieldType === 'TEXT' || fieldType === 'LONGTEXT') {
          length = null; // TEXT类型不需要长度
        } else if (!length && fieldType === 'VARCHAR') {
          length = 255; // VARCHAR默认长度
        }

        const defaultVal = a.default_value === '' || a.default_value === null || a.default_value === undefined 
          ? null 
          : a.default_value;

        // 在元数据表中创建属性记录（用于系统 UI 与后续管理）
        await db.SysAttribute.create({
          id: uuidv4(),
          entity_id: id,
          attribute_name: attributeName,
          display_name: displayName,
          type: fieldType,
          length: length || 0,
          is_nullable: a.is_nullable !== false ? 1 : 0,
          default_value: defaultVal,
          picklist: a.picklist || null,
          is_system_att: a.is_system_att ? 1 : 0,
          sort_order: a.sort_order || 0,
        }, { transaction: t });

        // 生成ALTER TABLE SQL，添加COMMENT
        let colDef = `\`${attributeName}\` ${fieldType}`;
        if (length && (fieldType === 'VARCHAR' || fieldType === 'CHAR')) {
          colDef += `(${length})`;
        }
        colDef += ` ${a.is_nullable !== false ? 'NULL' : 'NOT NULL'}`;
        if (defaultVal !== null && defaultVal !== undefined) {
          if (fieldType === 'INT' || fieldType === 'TINYINT' || fieldType === 'BIGINT') {
            colDef += ` DEFAULT ${defaultVal}`;
          } else {
            colDef += ` DEFAULT '${defaultVal}'`;
          }
        }
        // 添加COMMENT，使用字段中文名
        if (displayName) {
          const escapedComment = displayName.replace(/'/g, "''");
          colDef += ` COMMENT '${escapedComment}'`;
        }
        
        // 在数据库中执行 ALTER TABLE 添加列
        const addSql = `ALTER TABLE \`${tableName}\` ADD COLUMN ${colDef};`;
        await db.sequelize.query(addSql, { transaction: t });
      }

      await t.commit();
      res.json({ code: 0, message: 'updated' });
    } catch (err) {
      await t.rollback();
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  /**
    删除实体
    - 先校验是否有外键依赖（information_schema.KEY_COLUMN_USAGE）,若存在外键引用，则返回错误并提示引用表/列
    - 否则 DROP 表并将 SysEntity 与该实体下的 SysAttribute 标记为已删除
  */
  async remove(req, res) {
    const t = await db.sequelize.transaction();
    try {
      const { id } = req.body;
      const ent = await db.SysEntity.findByPk(id);
      if (!ent) return res.status(404).json({ code: 404, message: 'not found' });
      const tableName = ent.table_name || ent.entity_code;

      // 检查外键依赖
      const dbName = db.sequelize.config.database;
      const sqlCheck = `SELECT COUNT(*) as cnt FROM information_schema.KEY_COLUMN_USAGE WHERE REFERENCED_TABLE_NAME = ? AND TABLE_SCHEMA = ?;`;
      const rows = await db.sequelize.query(sqlCheck, { replacements: [tableName, dbName], type: QueryTypes.SELECT });
      const cnt = rows && rows[0] && rows[0].cnt ? Number(rows[0].cnt) : 0;
      if (cnt > 0) {
        // 尝试列出引用表
        const referringSql = `
          SELECT TABLE_NAME, COLUMN_NAME 
          FROM information_schema.KEY_COLUMN_USAGE 
          WHERE REFERENCED_TABLE_NAME = ? AND TABLE_SCHEMA = ?`;
        const refs = await db.sequelize.query(referringSql, { replacements: [tableName, dbName], type: QueryTypes.SELECT });
        
        // 如果存在外键依赖，列出引用表和列，提示用户先解除引用关系或删除引用数据
        const refList = refs.map(r => `${r.TABLE_NAME}.${r.COLUMN_NAME}`).join(', ');
        
        // 回滚事务并提示用户先解除引用关系或删除引用数据
        await t.rollback();
        return res.status(400).json({ 
          code: 400, 
          message: `存在外键依赖，被以下表引用：${refList}。请先解除关联或删除引用数据。` 
        });
      }

      // 删除表并在元数据中做软删除处理
      const dropSql = `DROP TABLE IF EXISTS \`${tableName}\`;`;
      await db.sequelize.query(dropSql, { transaction: t });

      // 将实体及其字段在元数据中标记为已删除
      await db.SysEntity.update({ is_del: 1 }, { where: { id }, transaction: t });
      await db.SysAttribute.update({ is_del: 1 }, { where: { entity_id: id }, transaction: t });

      await t.commit();
      res.json({ code: 0, message: 'deleted' });
    } catch (err) {
      await t.rollback();
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  /**
    将指定实体的数据库表结构同步到 SysAttribute 元数据表
    调用上方的 `syncEntityStructure` 执行单表同步
   */
  async sync(req, res) {
    try {
      const { id } = req.body;
      await syncEntityStructure(id, req.user ? req.user.id : null);
      res.json({ code: 0, message: 'Sync successful' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'Sync failed: ' + err.message });
    }
  },
  
  /**
   批量同步数据库中所有表到 SysEntity/SysAttribute
    - 会扫描数据库中所有表（排除 SequelizeMeta），自动在 SysEntity 中创建缺失的实体记录
    - 对每个表调用 `syncEntityStructure` 完成列级别的同步
  */
  async syncAll(req, res) {
    try {
      const queryInterface = db.sequelize.getQueryInterface();
      // 获取数据库中所有表
      const allTables = await queryInterface.showAllTables();
      
      const userId = req.user ? req.user.id : null;
      const results = { success: 0, failed: 0, new: 0, errors: [] };
      
      // 排除 SequelizeMeta 表
      const tables = allTables.filter(t => t.toLowerCase() !== 'sequelizemeta');
      
      const dbName = db.sequelize.config.database; // 直接从配置获取

      for (const tableName of tables) {
        try {
           const [tableMeta] = await db.sequelize.query(
             `SELECT TABLE_COMMENT FROM information_schema.TABLES WHERE TABLE_SCHEMA = :dbName AND TABLE_NAME = :tableName LIMIT 1`,
             { 
                replacements: { dbName, tableName },
                type: QueryTypes.SELECT 
             }
           );
           // 如果表注释存在且不为空，则使用表注释，否则使用表名
           const tableComment = (tableMeta && tableMeta.TABLE_COMMENT) ? tableMeta.TABLE_COMMENT : tableName;
           
           console.log(`[SyncAll] Table: ${tableName}, Comment: ${tableMeta?.TABLE_COMMENT}`);

           // 检查实体是否存在（包括已逻辑删除的）
           let ent = await db.SysEntity.findOne({ 
               where: { entity_code: tableName },
               paranoid: false 
           });
           
           if (!ent) {
               // 全新创建
               ent = await db.SysEntity.create({
                  id: uuidv4(),
                  entity_code: tableName,
                  entity_name: tableComment, 
                  description: tableComment,
                  table_name: tableName, // 必须设置 table_name
                  create_user_id: userId,
                  create_time: new Date(),
                  is_del: 0
               });
               results.new++;
           } else {
               if (ent.is_del === 1) {
                    ent.is_del = 0;
                    results.new++;
               }
               if (tableComment && tableComment !== tableName && ent.entity_name !== tableComment) {
                   ent.entity_name = tableComment;
                   ent.description = tableComment;
                   ent.modify_time = new Date();
                   if (userId) ent.modify_user_id = userId;
                   await ent.save();
               } else {

               }
           }
           
           // 同步结构
           await syncEntityStructure(ent.id, userId);
           results.success++;
        } catch (e) {
          results.failed++;
          results.errors.push(`${tableName}: ${e.message}`);
        }
      }
      
      res.json({ code: 0, message: `同步完成。发现并添加了 ${results.new} 个新表。`, data: results });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'Batch sync failed: ' + err.message });
    }
  },
};



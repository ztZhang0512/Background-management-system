/**
  敏感词检测工具
  - 从敏感词词库文件夹加载词条并构建Trie前缀树以便高效匹配
 */
const fs = require('fs');
const path = require('path');

/*
  TrieNode 类
  - 表示前缀树的单个节点
  - `children` 存放子节点映射（字符 -> TrieNode）
  - `isEndOfWord` 标记该节点是否为词条的结尾
*/
class TrieNode {
  constructor() {
    this.children = {};
    this.isEndOfWord = false;
  }
}

/*
  Trie 类前缀树实现
  - 提供词条插入与文本检索功能
  - `insert(word)` 将一个词条逐字符插入到树中
  - `search(text)` 在给定文本中查找所有匹配的敏感词（遇到词条即记录并跳出当前位置匹配）
*/
class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  // 将一个词插入到 Trie 中
  insert(word) {
    let node = this.root;
    for (let char of word) {
      if (!node.children[char]) {
        node.children[char] = new TrieNode();
      }
      node = node.children[char];
    }
    node.isEndOfWord = true;
  }

  // 在文本中查找敏感词
  search(text) {
    const sensitiveWords = [];
    const len = text.length;

    for (let i = 0; i < len; i++) {
      let node = this.root;
      let j = i;

      while (j < len && node.children[text[j]]) {
        node = node.children[text[j]];
        if (node.isEndOfWord) {
          // 记录从 i 到 j 的敏感词
          const word = text.substring(i, j + 1);
          sensitiveWords.push(word);
          break; // 匹配到一个就停止当前位置的进一步向后匹配
        }
        j++;
      }
    }

    return sensitiveWords;
  }
}

// 全局 Trie 实例（懒加载），保存已加载的敏感词树
let sensitiveTrie = new Trie();
let isLoaded = false;

// 预处理文本，去除所有可能干扰匹配的特殊字符和空白
function cleanText(text) {
  if (!text) return '';
  // 移除空白字符、标点符号及英文转小写
  return String(text).replace(/[\s*\.@#￥$!&+\-_\/\\|~`'",;:?!。，、；：？！（）\(\)\[\]{}【】《》<>""'']/g, '').toLowerCase();
}

function loadSensitiveWords() {
  if (isLoaded) return;
  
  const lexDir = path.join(__dirname, '../../Sensitive-lexicon-1.2/Vocabulary');
  
  // Initialize trie if not already
  if (!sensitiveTrie) {
    sensitiveTrie = new Trie();
  }
  
  if (fs.existsSync(lexDir)) {
    console.log('开始加载敏感词库...');
    const files = fs.readdirSync(lexDir);
    let count = 0;

    files.forEach(file => {
      if (file.endsWith('.txt')) {
        const lines = fs.readFileSync(path.join(lexDir, file), 'utf8')
          .split(/[\r\n]+/)
          .filter(line => line.trim().length > 0);
          
        lines.forEach(line => {
          let word = cleanText(line);
          if (word) {
            sensitiveTrie.insert(word);
            count++;
          }
        });
      }
    });

    isLoaded = true;
    console.log(`敏感词库加载完成，共 ${count} 个词`);
  } else {
    console.warn('警告: 未找到敏感词库目录。');
  }
}

function checkSensitiveWords(text) {
  // If not loaded, try loading it once
  if (!isLoaded) {
    loadSensitiveWords();
  }
  if (!text) return { hasSensitive: false, sensitiveWords: [] };
  
  // 仅在预处理的文本上检测
  const cleanedText = cleanText(text);

  const matchedWords = sensitiveTrie.search(cleanedText);
  if (matchedWords && matchedWords.length > 0) {
    console.warn(`检测到敏感词: ${matchedWords.join(', ')}`);
    return { hasSensitive: true, sensitiveWords: matchedWords };
  }

  return { hasSensitive: false, sensitiveWords: [] };
}

function reloadSensitiveWords() {
  isLoaded = false;
  sensitiveTrie = new Trie();
  loadSensitiveWords();
}

module.exports = {
  checkSensitiveWords,
  reloadSensitiveWords
};
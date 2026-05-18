<!-- 通用模态框 -->
<template>
  <div class="icon-selector">
    <a-input-group compact>
      <a-input v-model:value="displayValue" style="width: calc(100% - 64px)" placeholder="请选择图标" readonly>
        <template #prefix>
          <component :is="iconMap[modelValue]" v-if="modelValue && iconMap[modelValue]" />
        </template>
        <template #suffix v-if="modelValue">
          <span style="color: #999; font-size: 12px">{{ modelValue }}</span>
        </template>
      </a-input>
      <a-button type="primary" @click="visible = true">选择</a-button>
    </a-input-group>

    <a-modal
      v-model:visible="visible"
      title="选择图标"
      width="800px"
      :footer="null"
      class="icon-modal"
    >
      <div style="margin-bottom: 16px">
        <a-input v-model:value="searchText" placeholder="搜索图标..." allow-clear>
          <template #prefix>
            <SearchOutlined />
          </template>
        </a-input>
      </div>
      <a-collapse v-model:activeKey="activeKey" accordion>
        <a-collapse-panel v-for="cat in filteredCategories" :key="cat.key" :header="cat.title">
          <div class="icon-grid">
            <div 
              v-for="icon in cat.icons" 
              :key="icon" 
              class="icon-item" 
              :class="{ active: modelValue === icon }"
              @click="handleSelect(icon)"
            >
              <component :is="iconMap[icon]" class="icon-render" />
              <span class="icon-name">{{ icon }}</span>
            </div>
          </div>
        </a-collapse-panel>
      </a-collapse>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import * as Icons from '@ant-design/icons-vue';
import { SearchOutlined } from '@ant-design/icons-vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:modelValue']);

const visible = ref(false);
const activeKey = ref('directional');
const searchText = ref('');
const displayValue = computed(() => props.modelValue);

const iconMap = {};
for (const key in Icons) {
  iconMap[key] = Icons[key];
}

const categories = [
  {
    key: 'directional',
    title: '方向性图标',
    icons: [
      'StepBackwardOutlined', 'StepForwardOutlined', 'FastBackwardOutlined', 'FastForwardOutlined', 'ShrinkOutlined', 'ArrowsAltOutlined', 'DownOutlined', 'UpOutlined', 'LeftOutlined', 'RightOutlined', 'CaretUpOutlined', 'CaretDownOutlined', 'CaretLeftOutlined', 'CaretRightOutlined', 'UpCircleOutlined', 'DownCircleOutlined', 'LeftCircleOutlined', 'RightCircleOutlined', 'DoubleRightOutlined', 'DoubleLeftOutlined', 'VerticalLeftOutlined', 'VerticalRightOutlined', 'ForwardOutlined', 'BackwardOutlined', 'RollbackOutlined', 'EnterOutlined', 'RetweetOutlined', 'SwapOutlined', 'SwapLeftOutlined', 'SwapRightOutlined', 'ArrowUpOutlined', 'ArrowDownOutlined', 'ArrowLeftOutlined', 'ArrowRightOutlined', 'PlayCircleOutlined', 'UpSquareOutlined', 'DownSquareOutlined', 'LeftSquareOutlined', 'RightSquareOutlined', 'LoginOutlined', 'LogoutOutlined', 'MenuFoldOutlined', 'MenuUnfoldOutlined', 'BorderBottomOutlined', 'BorderHorizontalOutlined', 'BorderInnerOutlined', 'BorderOuterOutlined', 'BorderLeftOutlined', 'BorderRightOutlined', 'BorderTopOutlined', 'BorderVerticleOutlined', 'PicCenterOutlined', 'PicLeftOutlined', 'PicRightOutlined', 'RadiusBottomleftOutlined', 'RadiusBottomrightOutlined', 'RadiusUpleftOutlined', 'RadiusUprightOutlined', 'FullscreenOutlined', 'FullscreenExitOutlined'
    ]
  },
  {
    key: 'suggested',
    title: '提示建议性图标',
    icons: [
      'QuestionOutlined', 'QuestionCircleOutlined', 'PlusOutlined', 'PlusCircleOutlined', 'PauseOutlined', 'PauseCircleOutlined', 'MinusOutlined', 'MinusCircleOutlined', 'PlusSquareOutlined', 'MinusSquareOutlined', 'InfoOutlined', 'InfoCircleOutlined', 'ExclamationOutlined', 'ExclamationCircleOutlined', 'CloseOutlined', 'CloseCircleOutlined', 'CloseSquareOutlined', 'CheckOutlined', 'CheckCircleOutlined', 'CheckSquareOutlined', 'ClockCircleOutlined', 'WarningOutlined', 'IssuesCloseOutlined', 'StopOutlined'
    ]
  },
  {
    key: 'editor',
    title: '编辑类图标',
    icons: [
      'EditOutlined', 'FormOutlined', 'CopyOutlined', 'ScissorOutlined', 'DeleteOutlined', 'SnippetsOutlined', 'DiffOutlined', 'HighlightOutlined', 'AlignCenterOutlined', 'AlignLeftOutlined', 'AlignRightOutlined', 'BgColorsOutlined', 'BoldOutlined', 'ItalicOutlined', 'UnderlineOutlined', 'StrikethroughOutlined', 'RedoOutlined', 'UndoOutlined', 'ZoomInOutlined', 'ZoomOutOutlined', 'FontColorsOutlined', 'FontSizeOutlined', 'LineHeightOutlined', 'DashOutlined', 'SmallDashOutlined', 'SortAscendingOutlined', 'SortDescendingOutlined', 'DragOutlined', 'OrderedListOutlined', 'UnorderedListOutlined', 'RadiusSettingOutlined', 'ColumnWidthOutlined', 'ColumnHeightOutlined'
    ]
  },
  {
    key: 'data',
    title: '数据类图标',
    icons: [
      'AreaChartOutlined', 'PieChartOutlined', 'BarChartOutlined', 'DotChartOutlined', 'LineChartOutlined', 'RadarChartOutlined', 'HeatMapOutlined', 'FallOutlined', 'RiseOutlined', 'StockOutlined', 'BoxPlotOutlined', 'FundOutlined', 'SlidersOutlined'
    ]
  },
  {
    key: 'brand',
    title: '品牌和标识',
    icons: [
      'AndroidOutlined', 'AppleOutlined', 'WindowsOutlined', 'IeOutlined', 'ChromeOutlined', 'GithubOutlined', 'AliwangwangOutlined', 'DingdingOutlined', 'WeiboOutlined', 'TaobaoOutlined', 'AlipayOutlined', 'Html5Outlined', 'TwitterOutlined', 'WechatOutlined', 'YoutubeOutlined', 'AmazonOutlined', 'GoogleOutlined', 'SkypeOutlined', 'CodepenOutlined', 'SinaOutlined', 'QqOutlined', 'MediumOutlined', 'LinkedinOutlined', 'DropboxOutlined', 'FacebookOutlined', 'CodeSandboxOutlined', 'SlackOutlined', 'RedditOutlined', 'InstagramOutlined', 'ZhihuOutlined', 'DribbbleOutlined', 'BehanceOutlined'
    ]
  },
  {
    key: 'web',
    title: '网站通用图标',
    icons: [
      'AccountBookOutlined', 'AimOutlined', 'AlertOutlined', 'ApartmentOutlined', 'ApiOutlined', 'AppstoreOutlined', 'AppstoreAddOutlined', 'AudioOutlined', 'AudioMutedOutlined', 'AuditOutlined', 'BankOutlined', 'BarcodeOutlined', 'BarsOutlined', 'BellOutlined', 'BlockOutlined', 'BookOutlined', 'BorderOutlined', 'BorderlessTableOutlined', 'BranchesOutlined', 'BugOutlined', 'BuildOutlined', 'BulbOutlined', 'CalculatorOutlined', 'CalendarOutlined', 'CameraOutlined', 'CarOutlined', 'CarryOutOutlined', 'CloudOutlined', 'CloudDownloadOutlined', 'CloudServerOutlined', 'CloudSyncOutlined', 'CloudUploadOutlined', 'ClusterOutlined', 'CodeOutlined', 'CoffeeOutlined', 'CommentOutlined', 'CompassOutlined', 'CompressOutlined', 'ConsoleSqlOutlined', 'ContactsOutlined', 'ContainerOutlined', 'ControlOutlined', 'CopyrightOutlined', 'CreditCardOutlined', 'CrownOutlined', 'CustomerServiceOutlined', 'DashboardOutlined', 'DatabaseOutlined', 'DeleteRowOutlined', 'DesktopOutlined', 'DislikeOutlined', 'DollarOutlined', 'DownloadOutlined', 'EnvironmentOutlined', 'EuroOutlined', 'ExceptionOutlined', 'ExpandOutlined', 'ExpandAltOutlined', 'ExperimentOutlined', 'ExportOutlined', 'EyeOutlined', 'EyeInvisibleOutlined', 'FieldBinaryOutlined', 'FieldNumberOutlined', 'FieldStringOutlined', 'FieldTimeOutlined', 'FileOutlined', 'FileAddOutlined', 'FileDoneOutlined', 'FileExcelOutlined', 'FileExclamationOutlined', 'FileGifOutlined', 'FileImageOutlined', 'FileJpgOutlined', 'FileMarkdownOutlined', 'FilePdfOutlined', 'FilePptOutlined', 'FileProtectOutlined', 'FileSearchOutlined', 'FileSyncOutlined', 'FileTextOutlined', 'FileUnknownOutlined', 'FileWordOutlined', 'FileZipOutlined', 'FilterOutlined', 'FireOutlined', 'FlagOutlined', 'FolderOutlined', 'FolderAddOutlined', 'FolderOpenOutlined', 'FolderViewOutlined', 'ForkOutlined', 'FormatPainterOutlined', 'FrownOutlined', 'FunctionOutlined', 'FundProjectionScreenOutlined', 'FunnelPlotOutlined', 'GatewayOutlined', 'GifOutlined', 'GiftOutlined', 'GlobalOutlined', 'GoldOutlined', 'GroupOutlined', 'HddOutlined', 'HeartOutlined', 'HistoryOutlined', 'HolderOutlined', 'HomeOutlined', 'HourglassOutlined', 'IdcardOutlined', 'ImportOutlined', 'InboxOutlined', 'InsertRowBelowOutlined', 'InsuranceOutlined', 'InteractionOutlined', 'KeyOutlined', 'LaptopOutlined', 'LayoutOutlined', 'LikeOutlined', 'LinkOutlined', 'LoadingOutlined', 'Loading3QuartersOutlined', 'LockOutlined', 'MacCommandOutlined', 'MailOutlined', 'ManOutlined', 'MedicineBoxOutlined', 'MehOutlined', 'MenuOutlined', 'MergeCellsOutlined', 'MessageOutlined', 'MobileOutlined', 'MoneyCollectOutlined', 'MonitorOutlined', 'MoreOutlined', 'NodeCollapseOutlined', 'NodeExpandOutlined', 'NodeIndexOutlined', 'NotificationOutlined', 'NumberOutlined', 'OneToOneOutlined', 'PaperClipOutlined', 'PartitionOutlined', 'PayCircleOutlined', 'PercentageOutlined', 'PhoneOutlined', 'PictureOutlined', 'PlaySquareOutlined', 'PoundOutlined', 'PoweroffOutlined', 'PrinterOutlined', 'ProfileOutlined', 'ProjectOutlined', 'PropertySafetyOutlined', 'PullRequestOutlined', 'PushpinOutlined', 'QrcodeOutlined', 'ReadOutlined', 'ReconciliationOutlined', 'RedEnvelopeOutlined', 'ReloadOutlined', 'RestOutlined', 'RobotOutlined', 'RocketOutlined', 'RotateLeftOutlined', 'RotateRightOutlined', 'SafetyOutlined', 'SafetyCertificateOutlined', 'SaveOutlined', 'ScanOutlined', 'ScheduleOutlined', 'SearchOutlined', 'SecurityScanOutlined', 'SelectOutlined', 'SendOutlined', 'SettingOutlined', 'ShakeOutlined', 'ShareAltOutlined', 'ShopOutlined', 'ShoppingOutlined', 'ShoppingCartOutlined', 'SisternodeOutlined', 'SkinOutlined', 'SmileOutlined', 'SolutionOutlined', 'SoundOutlined', 'SplitCellsOutlined', 'StarOutlined', 'SubnodeOutlined', 'SwitcherOutlined', 'SyncOutlined', 'TableOutlined', 'TabletOutlined', 'TagOutlined', 'TagsOutlined', 'TeamOutlined', 'ThunderboltOutlined', 'ToTopOutlined', 'ToolOutlined', 'TrademarkOutlined', 'TransactionOutlined', 'TranslationOutlined', 'TrophyOutlined', 'UngroupOutlined', 'UnlockOutlined', 'UploadOutlined', 'UsbOutlined', 'UserOutlined', 'UserAddOutlined', 'UserDeleteOutlined', 'UserGroupAddOutlined', 'UserGroupDeleteOutlined', 'UserSwitchOutlined', 'VerifiedOutlined', 'VideoCameraOutlined', 'VideoCameraAddOutlined', 'WalletOutlined', 'WhatsAppOutlined', 'WifiOutlined', 'WomanOutlined'
    ]
  }
];

const filteredCategories = computed(() => {
  if (!searchText.value) return categories;
  const lower = searchText.value.toLowerCase();
  return categories.map(cat => {
    const filteredIcons = cat.icons.filter(icon => icon.toLowerCase().includes(lower));
    return {
      ...cat,
      icons: filteredIcons
    };
  }).filter(cat => cat.icons.length > 0);
});

// 监听搜索，如果有搜索结果，自动展开第一个面板
watch(searchText, (val) => {
  if (val && filteredCategories.value.length > 0) {
    activeKey.value = filteredCategories.value[0].key;
  }
});

function handleSelect(icon) {
  emit('update:modelValue', icon);
  visible.value = false;
}
</script>

<style scoped>
.icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 16px;
  max-height: 400px;
  overflow-y: auto;
}
.icon-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
}
.icon-item:hover {
  background-color: #e6f7ff;
  border-color: #1890ff;
}
.icon-item.active {
  background-color: #1890ff;
  color: #fff;
}
.icon-render {
  font-size: 24px;
  margin-bottom: 8px;
}
.icon-name {
  font-size: 12px;
  text-align: center;
  word-break: break-all;
}
</style>

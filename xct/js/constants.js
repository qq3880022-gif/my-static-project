/**
 * 常量配置文件
 */

// 画布配置
const CANVAS_CONFIG = {
    width: 800,
    height: 600,
    gridSize: 20,
    gridColor: '#ccc',
    backgroundColor: '#fff'
};

// 道路绘制配置
const ROAD_CONFIG = {
    defaultLaneWidth: 3.75,  // 默认车道宽度（米）
    scale: 20,               // 比例尺：1米 = 20像素
    lineWidth: 2,            // 线条宽度
    dashArray: [10, 5],      // 虚线样式
    color: '#000000'         // 黑色
};

// 图形符号分类
const SYMBOL_CATEGORIES = {
    vehicles: {
        name: '车辆',
        symbols: [
            { id: 'car_top', name: '轿车(平面)', file: '轿车平面.png' },
            { id: 'car_side', name: '轿车(侧面)', file: '轿车侧面.png' },
            { id: 'bus_top', name: '客车(平面)', file: '客车平面.png' },
            { id: 'bus_side', name: '客车(侧面)', file: '客车侧面.png' },
            { id: 'truck_top', name: '货车(平面)', file: '货车平面.png' },
            { id: 'truck_side', name: '货车(侧面)', file: '货车侧面.png' },
            { id: 'tractor_top', name: '牵引车(平面)', file: '牵引车平面.png' },
            { id: 'tractor_side', name: '牵引车(侧面)', file: '牵引车侧面.png' },
            { id: 'trailer_top', name: '挂车(平面)', file: '挂车平面.png' },
            { id: 'trailer_side', name: '挂车(侧面)', file: '挂车侧面.png' }
        ]
    },
    people: {
        name: '人员',
        symbols: [
            { id: 'person', name: '人体', file: '人体.png' },
            { id: 'injured', name: '伤体', file: '伤体.png' },
            { id: 'deceased', name: '死者', file: '死者.png' }
        ]
    },
    traces: {
        name: '痕迹',
        symbols: [
            { id: 'collision', name: '碰撞点', file: '碰撞点.png' },
            { id: 'blood', name: '血迹', file: '血迹.png' },
            { id: 'tire_drag', name: '轮胎拖印', file: '轮胎拖印.png' },
            { id: 'tire_skid', name: '轮胎侧滑印', file: '轮胎侧滑印.png' },
            { id: 'tire_roll', name: '轮胎滚印', file: '轮胎滚印.png' },
            { id: 'scratch', name: '挫划印', file: '挫划印.png' },
            { id: 'debris', name: '散落物', file: '其他散落物.png' }
        ]
    },
    facilities: {
        name: '设施',
        symbols: [
            { id: 'direction', name: '方向标', file: '方向标.png' },
            { id: 'milestone', name: '里程碑', file: '里程碑.png' },
            { id: 'warning', name: '警示标志', file: '警示标志.png' },
            { id: 'building', name: '建筑物', file: '建筑物.png' },
            { id: 'tree_top', name: '树木(平面)', file: '树木平面.png' },
            { id: 'tree_side', name: '树木(侧面)', file: '树木侧面.png' },
            { id: 'tunnel', name: '隧道', file: '隧道.png' },
            { id: 'construction', name: '施工路段', file: '施工路段.png' },
            { id: 'service_area', name: '高速服务区', file: '高速服务区.png' },
            { id: 'water', name: '路面积水', file: '路面积水.png' },
            { id: 'livestock', name: '牲畜', file: '牲畜.png' },
            { id: 'injured_livestock', name: '伤畜', file: '伤畜.png' },
            { id: 'dead_livestock', name: '死畜', file: '死畜.png' }
        ]
    }
};

// 天气选项
const WEATHER_OPTIONS = ['晴', '雨', '雪', '雾', '大风', '结冰'];

// 路面性质选项
const ROAD_SURFACE_OPTIONS = ['沥青', '水泥'];

// 默认值
const DEFAULT_VALUES = {
    arriveTime: null,
    weather: '',
    location: '长深高速公路A线3203公里500米',
    roadSurface: '沥青',
    direction: '北',
    lanes: 3,
    laneWidth: 3.75,
    description: '',
    drawTime: null
};

// 方向选项
const DIRECTION_OPTIONS = ['北', '南', '东', '西', '东北', '西北', '东南', '西南'];

// 方向箭头角度映射（0度=向上/北）
const DIRECTION_ANGLES = {
    '北': 0, '东北': 45, '东': 90, '东南': 135,
    '南': 180, '西南': 225, '西': 270, '西北': 315
};


// IndexedDB配置
const DB_CONFIG = {
    name: 'AccidentDrawingDB',
    version: 1,
    storeName: 'drafts'
};

// 导出图片配置
const EXPORT_CONFIG = {
    format: 'png',
    quality: 1,
    multiplier: 2,  // 高清输出
    width: 2480,    // A4纸宽度(像素，300dpi)
    height: 3508    // A4纸高度(像素，300dpi)
};

/**
 * 内置SVG图形符号（国标简化版）
 * 不依赖外部图片文件
 */
function _svg(s) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }
const SYMBOL_SVGS = {
    // === 车辆 ===
    car_top: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><rect x="5" y="2" width="30" height="60" rx="6" fill="none" stroke="#000" stroke-width="2"/><rect x="9" y="8" width="22" height="10" rx="2" fill="none" stroke="#000" stroke-width="1.5"/><rect x="9" y="46" width="22" height="10" rx="2" fill="none" stroke="#000" stroke-width="1.5"/></svg>'),
    car_side: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40"><path d="M6,28 L6,18 L16,18 L24,6 L46,6 L54,14 L58,14 L58,28Z" fill="none" stroke="#000" stroke-width="2"/><circle cx="18" cy="32" r="5" fill="none" stroke="#000" stroke-width="2"/><circle cx="48" cy="32" r="5" fill="none" stroke="#000" stroke-width="2"/><line x1="24" y1="6" x2="24" y2="18" stroke="#000" stroke-width="1.5"/></svg>'),
    bus_top: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 80"><rect x="3" y="2" width="30" height="76" rx="4" fill="none" stroke="#000" stroke-width="2"/><rect x="7" y="5" width="22" height="8" rx="2" fill="none" stroke="#000" stroke-width="1.5"/><rect x="7" y="67" width="22" height="8" rx="2" fill="none" stroke="#000" stroke-width="1.5"/></svg>'),
    bus_side: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 40"><rect x="4" y="4" width="72" height="28" rx="4" fill="none" stroke="#000" stroke-width="2"/><circle cx="18" cy="36" r="5" fill="none" stroke="#000" stroke-width="2"/><circle cx="62" cy="36" r="5" fill="none" stroke="#000" stroke-width="2"/><line x1="20" y1="4" x2="20" y2="20" stroke="#000" stroke-width="1"/><line x1="36" y1="4" x2="36" y2="20" stroke="#000" stroke-width="1"/><line x1="52" y1="4" x2="52" y2="20" stroke="#000" stroke-width="1"/></svg>'),
    truck_top: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 72"><rect x="5" y="2" width="30" height="20" rx="4" fill="none" stroke="#000" stroke-width="2"/><rect x="3" y="24" width="34" height="46" rx="2" fill="none" stroke="#000" stroke-width="2"/></svg>'),
    truck_side: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 40"><rect x="2" y="4" width="24" height="28" rx="3" fill="none" stroke="#000" stroke-width="2"/><rect x="28" y="2" width="42" height="30" rx="2" fill="none" stroke="#000" stroke-width="2"/><circle cx="16" cy="36" r="5" fill="none" stroke="#000" stroke-width="2"/><circle cx="52" cy="36" r="5" fill="none" stroke="#000" stroke-width="2"/><circle cx="64" cy="36" r="5" fill="none" stroke="#000" stroke-width="2"/></svg>'),
    tractor_top: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><rect x="5" y="2" width="30" height="24" rx="5" fill="none" stroke="#000" stroke-width="2"/><rect x="10" y="28" width="20" height="34" rx="2" fill="none" stroke="#000" stroke-width="2"/><line x1="20" y1="26" x2="20" y2="28" stroke="#000" stroke-width="3"/></svg>'),
    tractor_side: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40"><rect x="2" y="4" width="28" height="26" rx="4" fill="none" stroke="#000" stroke-width="2"/><rect x="32" y="10" width="30" height="20" rx="2" fill="none" stroke="#000" stroke-width="2"/><circle cx="16" cy="34" r="5" fill="none" stroke="#000" stroke-width="2"/><circle cx="48" cy="34" r="5" fill="none" stroke="#000" stroke-width="2"/></svg>'),
    trailer_top: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><rect x="3" y="2" width="34" height="60" rx="2" fill="none" stroke="#000" stroke-width="2"/><line x1="3" y1="50" x2="37" y2="50" stroke="#000" stroke-width="1"/></svg>'),
    trailer_side: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 40"><rect x="2" y="2" width="68" height="28" rx="2" fill="none" stroke="#000" stroke-width="2"/><circle cx="20" cy="36" r="5" fill="none" stroke="#000" stroke-width="2"/><circle cx="52" cy="36" r="5" fill="none" stroke="#000" stroke-width="2"/></svg>'),
    // === 人员 ===
    person: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><circle cx="20" cy="10" r="7" fill="none" stroke="#000" stroke-width="2"/><line x1="20" y1="17" x2="20" y2="42" stroke="#000" stroke-width="2"/><line x1="8" y1="28" x2="32" y2="28" stroke="#000" stroke-width="2"/><line x1="20" y1="42" x2="10" y2="60" stroke="#000" stroke-width="2"/><line x1="20" y1="42" x2="30" y2="60" stroke="#000" stroke-width="2"/></svg>'),
    injured: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><circle cx="20" cy="10" r="7" fill="none" stroke="#000" stroke-width="2"/><line x1="20" y1="17" x2="20" y2="42" stroke="#000" stroke-width="2"/><line x1="8" y1="28" x2="32" y2="28" stroke="#000" stroke-width="2"/><line x1="20" y1="42" x2="10" y2="60" stroke="#000" stroke-width="2"/><line x1="20" y1="42" x2="30" y2="60" stroke="#000" stroke-width="2"/><line x1="10" y1="36" x2="30" y2="50" stroke="red" stroke-width="2"/><line x1="30" y1="36" x2="10" y2="50" stroke="red" stroke-width="2"/></svg>'),
    deceased: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40"><circle cx="10" cy="20" r="7" fill="none" stroke="#000" stroke-width="2"/><line x1="17" y1="20" x2="42" y2="20" stroke="#000" stroke-width="2"/><line x1="28" y1="10" x2="28" y2="30" stroke="#000" stroke-width="2"/><line x1="42" y1="20" x2="52" y2="10" stroke="#000" stroke-width="2"/><line x1="42" y1="20" x2="52" y2="30" stroke="#000" stroke-width="2"/><line x1="5" y1="5" x2="58" y2="35" stroke="red" stroke-width="1.5"/></svg>'),
    // === 痕迹 ===
    collision: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><line x1="20" y1="2" x2="20" y2="38" stroke="#000" stroke-width="2.5"/><line x1="2" y1="20" x2="38" y2="20" stroke="#000" stroke-width="2.5"/><line x1="7" y1="7" x2="33" y2="33" stroke="#000" stroke-width="2"/><line x1="33" y1="7" x2="7" y2="33" stroke="#000" stroke-width="2"/></svg>'),
    blood: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="12" cy="15" r="4" fill="red" stroke="none"/><circle cx="25" cy="10" r="3" fill="red" stroke="none"/><circle cx="20" cy="25" r="5" fill="red" stroke="none"/><circle cx="30" cy="28" r="3" fill="red" stroke="none"/><circle cx="10" cy="30" r="2" fill="red" stroke="none"/></svg>'),
    tire_drag: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><line x1="14" y1="4" x2="14" y2="60" stroke="#000" stroke-width="3"/><line x1="26" y1="4" x2="26" y2="60" stroke="#000" stroke-width="3"/></svg>'),
    tire_skid: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><path d="M10,4 Q30,20 10,36 Q30,52 10,60" fill="none" stroke="#000" stroke-width="3"/><path d="M22,4 Q42,20 22,36 Q42,52 22,60" fill="none" stroke="#000" stroke-width="3"/></svg>'),
    tire_roll: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><line x1="12" y1="4" x2="12" y2="60" stroke="#000" stroke-width="2" stroke-dasharray="4,3"/><line x1="28" y1="4" x2="28" y2="60" stroke="#000" stroke-width="2" stroke-dasharray="4,3"/></svg>'),
    scratch: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M5,35 L12,20 L8,18 L18,8 L14,6 L30,2" fill="none" stroke="#000" stroke-width="2.5"/></svg>'),
    debris: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><polygon points="10,8 14,8 12,4" fill="#000"/><polygon points="25,12 29,14 27,9" fill="#000"/><polygon points="8,22 12,24 10,19" fill="#000"/><polygon points="28,26 32,28 30,23" fill="#000"/><polygon points="16,30 20,32 18,27" fill="#000"/><polygon points="20,18 24,20 22,15" fill="#000"/></svg>'),
    // === 设施 ===
    direction: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 64"><polygon points="20,2 32,22 24,22 24,62 16,62 16,22 8,22" fill="#000"/></svg>'),
    milestone: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 56"><rect x="8" y="2" width="24" height="36" rx="2" fill="none" stroke="#000" stroke-width="2"/><text x="20" y="24" text-anchor="middle" font-size="12" font-family="SimHei" fill="#000">KM</text><line x1="20" y1="38" x2="20" y2="54" stroke="#000" stroke-width="3"/></svg>'),
    warning: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><polygon points="20,3 37,36 3,36" fill="none" stroke="#000" stroke-width="2.5"/><text x="20" y="32" text-anchor="middle" font-size="20" font-weight="bold" fill="#000">!</text></svg>'),
    building: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect x="6" y="12" width="28" height="26" fill="none" stroke="#000" stroke-width="2"/><polygon points="4,14 20,2 36,14" fill="none" stroke="#000" stroke-width="2"/><rect x="16" y="24" width="8" height="14" fill="none" stroke="#000" stroke-width="1.5"/></svg>'),
    tree_top: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="18" r="14" fill="none" stroke="#000" stroke-width="2"/><circle cx="20" cy="18" r="3" fill="#000"/></svg>'),
    tree_side: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 56"><circle cx="20" cy="16" r="14" fill="none" stroke="#000" stroke-width="2"/><line x1="20" y1="30" x2="20" y2="54" stroke="#000" stroke-width="3"/></svg>'),
    tunnel: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 40"><path d="M4,38 L4,14 Q4,2 24,2 Q44,2 44,14 L44,38" fill="none" stroke="#000" stroke-width="2.5"/><line x1="4" y1="38" x2="44" y2="38" stroke="#000" stroke-width="2"/></svg>'),
    construction: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><polygon points="20,3 37,36 3,36" fill="none" stroke="#000" stroke-width="2"/><rect x="14" y="16" width="12" height="18" fill="none" stroke="#000" stroke-width="1.5"/></svg>'),
    service_area: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect x="4" y="4" width="32" height="32" rx="4" fill="none" stroke="#000" stroke-width="2.5"/><text x="20" y="28" text-anchor="middle" font-size="22" font-weight="bold" fill="#000">P</text></svg>'),
    water: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 24"><path d="M2,12 Q8,4 14,12 Q20,20 26,12 Q32,4 38,12 Q44,20 48,12" fill="none" stroke="#00f" stroke-width="2"/><path d="M2,20 Q8,12 14,20 Q20,28 26,20" fill="none" stroke="#00f" stroke-width="1.5"/></svg>'),
    livestock: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 40"><ellipse cx="28" cy="20" rx="18" ry="10" fill="none" stroke="#000" stroke-width="2"/><circle cx="48" cy="14" r="6" fill="none" stroke="#000" stroke-width="2"/><line x1="16" y1="30" x2="16" y2="38" stroke="#000" stroke-width="2"/><line x1="24" y1="30" x2="24" y2="38" stroke="#000" stroke-width="2"/><line x1="32" y1="30" x2="32" y2="38" stroke="#000" stroke-width="2"/><line x1="40" y1="30" x2="40" y2="38" stroke="#000" stroke-width="2"/></svg>'),
    injured_livestock: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 40"><ellipse cx="28" cy="20" rx="18" ry="10" fill="none" stroke="#000" stroke-width="2"/><circle cx="48" cy="14" r="6" fill="none" stroke="#000" stroke-width="2"/><line x1="16" y1="30" x2="16" y2="38" stroke="#000" stroke-width="2"/><line x1="32" y1="30" x2="32" y2="38" stroke="#000" stroke-width="2"/><line x1="14" y1="10" x2="42" y2="30" stroke="red" stroke-width="2"/><line x1="42" y1="10" x2="14" y2="30" stroke="red" stroke-width="2"/></svg>'),
    dead_livestock: _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 40"><ellipse cx="28" cy="20" rx="18" ry="10" fill="none" stroke="#000" stroke-width="2"/><circle cx="48" cy="14" r="6" fill="none" stroke="#000" stroke-width="2"/><line x1="5" y1="5" x2="52" y2="36" stroke="red" stroke-width="2"/></svg>')
};


/**
 * 本地存储模块
 * 使用IndexedDB存储草稿数据
 */

// 全局事故数据对象
const AccidentData = {
    basicInfo: {
        arriveTime: null,
        weather: '',
        location: '长深高速公路A线3203公里500米',
        roadSurface: '沥青',
        direction: '北'
    },
    roadConfig: {
        lanes: 3,
        laneWidth: 3.75,
        emergencyLane: { enabled: false, sides: 'right', width: 2.5 },
        shoulder: { enabled: false, sides: 'left', width: 1.5 },
        guardrail: { enabled: false, sides: 'both', markInterval: 10 },
        curve: { enabled: false, direction: 'left', angle: 15 }
    },
    canvasData: null,
    description: '',
    drawTime: null,
    signatures: {
        investigator: null,
        drawer: null,
        witness: null
    }
};

// IndexedDB操作
let db = null;

/**
 * 打开数据库
 */
function openDB() {
    return new Promise((resolve, reject) => {
        if (db) {
            resolve(db);
            return;
        }

        const request = indexedDB.open(DB_CONFIG.name, DB_CONFIG.version);

        request.onerror = () => {
            console.error('打开数据库失败');
            reject(request.error);
        };

        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            if (!database.objectStoreNames.contains(DB_CONFIG.storeName)) {
                database.createObjectStore(DB_CONFIG.storeName, { keyPath: 'id' });
            }
        };
    });
}

/**
 * 保存草稿
 * @param {string} id - 草稿ID
 * @param {object} data - 草稿数据
 */
async function saveDraft(id, data) {
    try {
        const database = await openDB();
        return new Promise((resolve, reject) => {
            const tx = database.transaction(DB_CONFIG.storeName, 'readwrite');
            const store = tx.objectStore(DB_CONFIG.storeName);
            const draftData = {
                id: id,
                data: data,
                timestamp: Date.now()
            };
            store.put(draftData);
            tx.oncomplete = () => {
                console.log('草稿保存成功');
                resolve(true);
            };
            tx.onerror = () => {
                console.error('草稿保存失败');
                reject(tx.error);
            };
        });
    } catch (error) {
        console.error('保存草稿出错:', error);
        throw error;
    }
}

/**
 * 加载草稿
 * @param {string} id - 草稿ID
 */
async function loadDraft(id) {
    try {
        const database = await openDB();
        return new Promise((resolve, reject) => {
            const tx = database.transaction(DB_CONFIG.storeName, 'readonly');
            const store = tx.objectStore(DB_CONFIG.storeName);
            const request = store.get(id);
            request.onsuccess = () => {
                if (request.result) {
                    resolve(request.result.data);
                } else {
                    resolve(null);
                }
            };
            request.onerror = () => {
                reject(request.error);
            };
        });
    } catch (error) {
        console.error('加载草稿出错:', error);
        throw error;
    }
}

/**
 * 获取所有草稿列表
 */
async function getAllDrafts() {
    try {
        const database = await openDB();
        return new Promise((resolve, reject) => {
            const tx = database.transaction(DB_CONFIG.storeName, 'readonly');
            const store = tx.objectStore(DB_CONFIG.storeName);
            const request = store.getAll();
            request.onsuccess = () => {
                resolve(request.result);
            };
            request.onerror = () => {
                reject(request.error);
            };
        });
    } catch (error) {
        console.error('获取草稿列表出错:', error);
        throw error;
    }
}

/**
 * 删除草稿
 * @param {string} id - 草稿ID
 */
async function deleteDraft(id) {
    try {
        const database = await openDB();
        return new Promise((resolve, reject) => {
            const tx = database.transaction(DB_CONFIG.storeName, 'readwrite');
            const store = tx.objectStore(DB_CONFIG.storeName);
            store.delete(id);
            tx.oncomplete = () => {
                resolve(true);
            };
            tx.onerror = () => {
                reject(tx.error);
            };
        });
    } catch (error) {
        console.error('删除草稿出错:', error);
        throw error;
    }
}

/**
 * 自动保存到LocalStorage（快速备份）
 */
function quickSave() {
    try {
        localStorage.setItem('accidentData_backup', JSON.stringify(AccidentData));
        console.log('快速保存成功');
    } catch (error) {
        console.error('快速保存失败:', error);
    }
}

/**
 * 从LocalStorage恢复
 */
function quickLoad() {
    try {
        const data = localStorage.getItem('accidentData_backup');
        if (data) {
            const parsed = JSON.parse(data);
            Object.assign(AccidentData, parsed);
            console.log('快速加载成功');
            return true;
        }
        return false;
    } catch (error) {
        console.error('快速加载失败:', error);
        return false;
    }
}

/**
 * 更新事故数据
 * @param {string} path - 数据路径，如 'basicInfo.weather'
 * @param {any} value - 新值
 */
function updateData(path, value) {
    const keys = path.split('.');
    let obj = AccidentData;
    for (let i = 0; i < keys.length - 1; i++) {
        obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
}

/**
 * 获取事故数据
 * @param {string} path - 数据路径
 */
function getData(path) {
    const keys = path.split('.');
    let obj = AccidentData;
    for (const key of keys) {
        obj = obj[key];
        if (obj === undefined) return undefined;
    }
    return obj;
}

/**
 * 重置数据到默认值
 */
function resetData() {
    AccidentData.basicInfo = {
        arriveTime: null,
        weather: '',
        location: DEFAULT_VALUES.location,
        roadSurface: DEFAULT_VALUES.roadSurface,
        direction: DEFAULT_VALUES.direction
    };
    AccidentData.roadConfig = {
        lanes: DEFAULT_VALUES.lanes,
        laneWidth: DEFAULT_VALUES.laneWidth,
        emergencyLane: { enabled: false, sides: 'right', width: 2.5 },
        shoulder: { enabled: false, sides: 'left', width: 1.5 },
        guardrail: { enabled: false, sides: 'both', markInterval: 10 },
        curve: { enabled: false, direction: 'left', angle: 15 }
    };
    AccidentData.canvasData = null;
    AccidentData.description = '';
    AccidentData.drawTime = null;
    AccidentData.signatures = {
        investigator: null,
        drawer: null,
        witness: null
    };
}

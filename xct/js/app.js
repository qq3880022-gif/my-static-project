/**
 * 应用入口
 * 初始化所有模块并绑定事件
 */

// 应用初始化状态
let isInitialized = false;

/**
 * 应用初始化
 */
function initApp() {
    if (isInitialized) return;

    console.log('事故现场图绘制系统初始化中...');

    // 初始化画布
    initCanvas();

    // 初始化图标库
    initSymbolLibrary();

    // 初始化表单默认值
    initFormDefaults();

    // 绑定事件
    bindEvents();

    // 不自动加载上次的数据（每次进入是全新的）
    // 用户需要通过"加载草稿"来恢复之前的工作
    // 清除自动备份
    localStorage.removeItem('accidentData_backup');

    // 自动保存定时器
    setInterval(quickSave, 30000);

    isInitialized = true;
    console.log('初始化完成');
}

/**
 * 初始化表单默认值
 */
function initFormDefaults() {
    const now = new Date();
    const nowStr = now.toISOString().slice(0, 16);
    document.getElementById('arriveTime').value = nowStr;
    document.getElementById('drawTime').value = nowStr;
    document.getElementById('location').value = AccidentData.basicInfo.location;
    document.getElementById('weather').value = AccidentData.basicInfo.weather;
    document.getElementById('roadSurface').value = AccidentData.basicInfo.roadSurface;
    document.getElementById('direction').value = AccidentData.basicInfo.direction || '北';
}

/**
 * 恢复表单数据
 */
function restoreFormData() {
    if (AccidentData.basicInfo.arriveTime) {
        document.getElementById('arriveTime').value = AccidentData.basicInfo.arriveTime;
    }
    if (AccidentData.basicInfo.weather) {
        document.getElementById('weather').value = AccidentData.basicInfo.weather;
    }
    if (AccidentData.basicInfo.location) {
        document.getElementById('location').value = AccidentData.basicInfo.location;
    }
    if (AccidentData.basicInfo.roadSurface) {
        document.getElementById('roadSurface').value = AccidentData.basicInfo.roadSurface;
    }
    if (AccidentData.basicInfo.direction) {
        document.getElementById('direction').value = AccidentData.basicInfo.direction;
    }
    if (AccidentData.drawTime) {
        document.getElementById('drawTime').value = AccidentData.drawTime;
    }
    if (AccidentData.description) {
        document.getElementById('description').value = AccidentData.description;
    }
}

/**
 * 绑定所有事件
 */
function bindEvents() {
    // 基础信息保存按钮
    document.getElementById('saveInfoBtn').addEventListener('click', saveBasicInfo);

    // 道路设置面板
    bindRoadPanelEvents();

    // 画布工具栏
    bindCanvasToolbarEvents();

    // 图标库面板切换
    // window.toggleSymbolPanel 已在 symbolManager.js 中定义

    // 事故说明自动生成
    document.getElementById('generateDescBtn').addEventListener('click', () => {
        const desc = generateDescription();
        document.getElementById('description').value = desc;
        AccidentData.description = desc;
        quickSave();
    });

    // 事故说明输入
    document.getElementById('description').addEventListener('input', (e) => {
        AccidentData.description = e.target.value;
    });

    // 绘图时间
    document.getElementById('drawTime').addEventListener('change', (e) => {
        AccidentData.drawTime = e.target.value;
        quickSave();
    });

    // 保存草稿
    document.getElementById('saveDraftBtn').addEventListener('click', saveDraftHandler);

    // 加载草稿
    document.getElementById('loadDraftBtn').addEventListener('click', loadDraftHandler);

    // 导出图片
    document.getElementById('exportBtn').addEventListener('click', () => exportImage('png'));

    // 生成标尺
    document.getElementById('measureBtn').addEventListener('click', startMeasurementWizard);

    // 页面关闭前自动保存
    window.addEventListener('beforeunload', () => {
        quickSave();
    });
}

/**
 * 绑定道路设置面板事件
 */
function bindRoadPanelEvents() {
    // 车道数量按钮
    document.querySelectorAll('.lane-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.lane-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
        });
    });

    // 应急车道
    document.getElementById('emergencyEnabled').addEventListener('change', (e) => {
        const enabled = e.target.checked;
        document.getElementById('emergencySides').disabled = !enabled;
        document.getElementById('emergencyWidth').disabled = !enabled;
    });

    // 路肩
    document.getElementById('shoulderEnabled').addEventListener('change', (e) => {
        const enabled = e.target.checked;
        document.getElementById('shoulderSides').disabled = !enabled;
        document.getElementById('shoulderWidth').disabled = !enabled;
    });

    // 护栏
    document.getElementById('guardrailEnabled').addEventListener('change', (e) => {
        const enabled = e.target.checked;
        document.getElementById('guardrailSides').disabled = !enabled;
        document.getElementById('guardrailInterval').disabled = !enabled;
    });

    // 弯道
    document.getElementById('curveEnabled').addEventListener('change', (e) => {
        const enabled = e.target.checked;
        document.getElementById('curveDirection').disabled = !enabled;
        document.getElementById('curveAngle').disabled = !enabled;
    });

    // 生成道路按钮
    document.getElementById('generateRoadBtn').addEventListener('click', () => {
        const config = getRoadConfigFromForm();
        saveRoadConfig(config);
        generateRoad(config);
    });
}

/**
 * 绑定画布工具栏事件
 */
function bindCanvasToolbarEvents() {
    // 切换网格
    document.getElementById('toggleGrid').addEventListener('click', toggleGrid);

    // 放大
    document.getElementById('zoomIn').addEventListener('click', zoomIn);

    // 缩小
    document.getElementById('zoomOut').addEventListener('click', zoomOut);

    // 重置视图
    document.getElementById('resetView').addEventListener('click', resetView);

    // 添加文字
    document.getElementById('addTextBtn').addEventListener('click', addTextAnnotation);

    // 删除选中
    document.getElementById('deleteBtn').addEventListener('click', deleteSymbol);
}

/**
 * 保存基础信息
 */
function saveBasicInfo() {
    AccidentData.basicInfo = {
        arriveTime: document.getElementById('arriveTime').value,
        weather: document.getElementById('weather').value,
        location: document.getElementById('location').value,
        roadSurface: document.getElementById('roadSurface').value,
        direction: document.getElementById('direction').value
    };

    quickSave();
    alert('基础信息已保存');
}

/**
 * 切换道路设置面板
 */
function toggleRoadPanel() {
    const content = document.getElementById('roadPanelContent');
    const icon = document.getElementById('roadPanelIcon');

    if (content.classList.contains('show')) {
        content.classList.remove('show');
        icon.textContent = '▼';
    } else {
        content.classList.add('show');
        icon.textContent = '▲';
    }
}

/**
 * 保存草稿处理
 */
async function saveDraftHandler() {
    const draftId = `draft_${Date.now()}`;

    // 收集所有数据
    AccidentData.basicInfo = {
        arriveTime: document.getElementById('arriveTime').value,
        weather: document.getElementById('weather').value,
        location: document.getElementById('location').value,
        roadSurface: document.getElementById('roadSurface').value,
        direction: document.getElementById('direction').value
    };
    AccidentData.description = document.getElementById('description').value;
    AccidentData.drawTime = document.getElementById('drawTime').value;

    const canvas = getCanvas();
    if (canvas) {
        AccidentData.canvasData = canvas.toJSON();
    }

    try {
        await saveDraft(draftId, AccidentData);
        alert('草稿保存成功');
    } catch (error) {
        console.error('保存草稿失败:', error);
        alert('草稿保存失败');
    }
}

// 存储当前草稿列表
let currentDrafts = [];

/**
 * 加载草稿处理
 */
async function loadDraftHandler() {
    try {
        const drafts = await getAllDrafts();

        if (drafts.length === 0) {
            alert('没有保存的草稿');
            return;
        }

        currentDrafts = drafts;
        showDraftList(drafts);
    } catch (error) {
        console.error('加载草稿失败:', error);
        alert('加载草稿失败');
    }
}

/**
 * 显示草稿列表
 */
function showDraftList(drafts) {
    const container = document.getElementById('draftListContainer');
    container.innerHTML = '';

    drafts.forEach((draft, index) => {
        const date = new Date(draft.timestamp);
        const dateStr = date.toLocaleString();
        
        const item = document.createElement('div');
        item.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 10px; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; transition: background-color 0.2s;';
        item.innerHTML = `
            <span style="flex: 1;">${index + 1}. ${dateStr}</span>
            <button class="btn" style="padding: 5px 10px; font-size: 12px; margin-left: 10px;" onclick="event.stopPropagation(); deleteDraftItem(${index})">删除</button>
        `;
        
        item.addEventListener('click', () => selectDraft(index));
        item.addEventListener('mouseenter', () => item.style.backgroundColor = '#f0f0f0');
        item.addEventListener('mouseleave', () => item.style.backgroundColor = 'transparent');
        
        container.appendChild(item);
    });

    document.getElementById('draftListModal').style.display = 'flex';
}

/**
 * 关闭草稿列表
 */
function closeDraftList() {
    document.getElementById('draftListModal').style.display = 'none';
    currentDrafts = [];
}

/**
 * 选择草稿
 */
async function selectDraft(index) {
    if (index < 0 || index >= currentDrafts.length) return;
    
    const draft = currentDrafts[index];
    Object.assign(AccidentData, draft.data);

    // 恢复表单
    restoreFormData();

    // 恢复画布
    if (AccidentData.canvasData) {
        const canvas = getCanvas();
        canvas.loadFromJSON(AccidentData.canvasData, () => {
            // 重新绘制网格（loadFromJSON会清除所有对象）
            if (typeof drawGrid === 'function') {
                drawGrid();
            }
            canvas.renderAll();
        });
    }

    // 恢复签名
    loadSavedSignatures();

    closeDraftList();
    alert('草稿加载成功');
}

/**
 * 删除草稿
 */
async function deleteDraftItem(index) {
    if (index < 0 || index >= currentDrafts.length) return;
    
    if (!confirm('确定要删除这个草稿吗？')) return;
    
    try {
        const draft = currentDrafts[index];
        await deleteDraft(draft.id);
        
        // 刷新列表
        const drafts = await getAllDrafts();
        if (drafts.length === 0) {
            closeDraftList();
            alert('没有更多草稿了');
        } else {
            currentDrafts = drafts;
            showDraftList(drafts);
        }
    } catch (error) {
        console.error('删除草稿失败:', error);
        alert('删除草稿失败');
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initApp);

// 暴露全局函数
window.toggleRoadPanel = toggleRoadPanel;
window.toggleSymbolPanel = toggleSymbolPanel;
window.openSignature = openSignature;
window.closeSignature = closeSignature;
window.clearSignature = clearSignature;
window.confirmSignature = confirmSignature;
window.scaleSymbol = scaleSymbol;
window.rotateSymbol = rotateSymbol;
window.flipSymbol = flipSymbol;
window.closeDraftList = closeDraftList;
window.selectDraft = selectDraft;
window.deleteDraftItem = deleteDraftItem;
window.bringToFront = bringToFront;
window.sendToBack = sendToBack;
window.duplicateSymbol = duplicateSymbol;
window.deleteSymbol = deleteSymbol;
window.startMeasurementWizard = startMeasurementWizard;
window.confirmBaseline = confirmBaseline;
window.cancelMeasurement = cancelMeasurement;
window.showTriangulation = showTriangulation;
window.closeTriangle = closeTriangle;
window.doTriangulate = doTriangulate;
window.deleteMeasureLine = deleteMeasureLine;
window.startAddLine = startAddLine;

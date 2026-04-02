/**
 * 画布核心模块
 * 基于Fabric.js实现画布绑定、网格绘制、对象操作
 */

let mainCanvas = null;
let isGridVisible = true;
let gridGroup = null;

/**
 * 初始化画布
 */
function initCanvas() {
    const wrapper = document.getElementById('canvasWrapper');
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;

    mainCanvas = new fabric.Canvas('mainCanvas', {
        width: width,
        height: height,
        backgroundColor: CANVAS_CONFIG.backgroundColor,
        selection: true,
        preserveObjectStacking: true
    });

    // 绘制网格
    drawGrid();

    // 设置画布事件
    setupCanvasEvents();

    // 监听窗口大小变化
    window.addEventListener('resize', handleResize);

    return mainCanvas;
}

/**
 * 绘制网格背景
 */
function drawGrid() {
    if (!mainCanvas) return;

    // 移除旧网格
    if (gridGroup) {
        mainCanvas.remove(gridGroup);
    }

    if (!isGridVisible) return;

    const gridLines = [];
    const gridSize = CANVAS_CONFIG.gridSize;
    const width = mainCanvas.width;
    const height = mainCanvas.height;

    // 绘制垂直线
    for (let i = 0; i <= width / gridSize; i++) {
        const line = new fabric.Line([i * gridSize, 0, i * gridSize, height], {
            stroke: CANVAS_CONFIG.gridColor,
            strokeWidth: 0.5,
            selectable: false,
            evented: false
        });
        gridLines.push(line);
    }

    // 绘制水平线
    for (let i = 0; i <= height / gridSize; i++) {
        const line = new fabric.Line([0, i * gridSize, width, i * gridSize], {
            stroke: CANVAS_CONFIG.gridColor,
            strokeWidth: 0.5,
            selectable: false,
            evented: false
        });
        gridLines.push(line);
    }

    // 创建网格组
    gridGroup = new fabric.Group(gridLines, {
        selectable: false,
        evented: false,
        excludeFromExport: true
    });

    mainCanvas.add(gridGroup);
    mainCanvas.sendToBack(gridGroup);
}

/**
 * 切换网格显示
 */
function toggleGrid() {
    isGridVisible = !isGridVisible;
    drawGrid();
    mainCanvas.renderAll();
}

/**
 * 设置画布事件
 */
function setupCanvasEvents() {
    // 对象选中事件
    mainCanvas.on('selection:created', handleSelection);
    mainCanvas.on('selection:updated', handleSelection);
    mainCanvas.on('selection:cleared', handleDeselection);

    // 对象修改事件
    mainCanvas.on('object:modified', handleObjectModified);

    // 鼠标滚轮缩放
    mainCanvas.on('mouse:wheel', handleMouseWheel);

    // 触摸事件（移动端）
    setupTouchEvents();

    // 测距模块点击事件
    mainCanvas.on('mouse:down', function(opt) {
        if (typeof handleCanvasClick === 'function') {
            handleCanvasClick(opt);
        }
    });
}

/**
 * 处理对象选中
 */
function handleSelection(e) {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject && activeObject.type !== 'activeSelection') {
        showEditMenu(e);
    }
}

/**
 * 处理取消选中
 */
function handleDeselection() {
    hideEditMenu();
}

/**
 * 处理对象修改
 */
function handleObjectModified(e) {
    // 保存到数据
    AccidentData.canvasData = mainCanvas.toJSON();
    quickSave();
}

/**
 * 处理鼠标滚轮缩放
 */
function handleMouseWheel(opt) {
    const delta = opt.e.deltaY;
    let zoom = mainCanvas.getZoom();
    zoom *= 0.999 ** delta;
    zoom = Math.min(Math.max(0.5, zoom), 3);
    mainCanvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom);
    opt.e.preventDefault();
    opt.e.stopPropagation();
}

/**
 * 设置触摸事件（移动端双指缩放）
 */
function setupTouchEvents() {
    let isPinching = false;
    let lastDistance = 0;

    mainCanvas.upperCanvasEl.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
            isPinching = true;
            lastDistance = getTouchDistance(e.touches);
        }
    });

    mainCanvas.upperCanvasEl.addEventListener('touchmove', (e) => {
        if (isPinching && e.touches.length === 2) {
            const distance = getTouchDistance(e.touches);
            const zoom = mainCanvas.getZoom() * (distance / lastDistance);
            mainCanvas.setZoom(Math.min(Math.max(0.5, zoom), 3));
            lastDistance = distance;
            e.preventDefault();
        }
    });

    mainCanvas.upperCanvasEl.addEventListener('touchend', () => {
        isPinching = false;
    });
}

/**
 * 计算双指距离
 */
function getTouchDistance(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
}

/**
 * 显示编辑菜单
 */
function showEditMenu(e) {
    const menu = document.getElementById('editMenu');
    const pointer = mainCanvas.getPointer(e.e);

    menu.style.display = 'flex';
    menu.style.left = `${pointer.x + 20}px`;
    menu.style.top = `${pointer.y + 20}px`;
}

/**
 * 隐藏编辑菜单
 */
function hideEditMenu() {
    document.getElementById('editMenu').style.display = 'none';
}

/**
 * 缩放选中对象
 * @param {number} factor - 缩放因子
 */
function scaleSymbol(factor) {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject) {
        activeObject.scale(activeObject.scaleX * factor);
        activeObject.setCoords();
        mainCanvas.renderAll();
        handleObjectModified();
    }
}

/**
 * 旋转选中对象
 * @param {number} angle - 旋转角度
 */
function rotateSymbol(angle) {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject) {
        activeObject.rotate((activeObject.angle || 0) + angle);
        activeObject.setCoords();
        mainCanvas.renderAll();
        handleObjectModified();
    }
}

/**
 * 翻转选中对象
 * @param {string} direction - 翻转方向 'x' 或 'y'
 */
function flipSymbol(direction) {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject) {
        if (direction === 'x') {
            activeObject.set('flipX', !activeObject.flipX);
        } else {
            activeObject.set('flipY', !activeObject.flipY);
        }
        activeObject.setCoords();
        mainCanvas.renderAll();
        handleObjectModified();
    }
}

/**
 * 置顶选中对象
 */
function bringToFront() {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject) {
        mainCanvas.bringToFront(activeObject);
        mainCanvas.renderAll();
        handleObjectModified();
    }
}

/**
 * 置底选中对象
 */
function sendToBack() {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject) {
        // 保持网格在最底层
        mainCanvas.sendToBack(activeObject);
        if (gridGroup) {
            mainCanvas.sendToBack(gridGroup);
        }
        mainCanvas.renderAll();
        handleObjectModified();
    }
}

/**
 * 复制选中对象
 */
function duplicateSymbol() {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject) {
        activeObject.clone((cloned) => {
            cloned.set({
                left: cloned.left + 20,
                top: cloned.top + 20
            });
            mainCanvas.add(cloned);
            mainCanvas.setActiveObject(cloned);
            mainCanvas.renderAll();
            handleObjectModified();
        });
    }
}

/**
 * 删除选中对象
 */
function deleteSymbol() {
    const activeObject = mainCanvas.getActiveObject();
    if (activeObject) {
        const labelCategory = activeObject._labelCategory;
        const autoId = activeObject._autoId;

        // 如果是带编号的主元素，同时删除其标签
        if (activeObject._isMainSymbol && autoId) {
            const labelObj = mainCanvas.getObjects().find(o => o._isLabel && o._parentId === autoId);
            if (labelObj) {
                mainCanvas.remove(labelObj);
            }
        }

        mainCanvas.remove(activeObject);
        mainCanvas.renderAll();
        hideEditMenu();

        // 删除后重排编号
        if (labelCategory) {
            renumberCategory(labelCategory);
        }

        handleObjectModified();
    }
}

/**
 * 添加文字标注
 */
function addTextAnnotation() {
    const text = new fabric.IText('双击编辑文字', {
        left: mainCanvas.width / 2,
        top: mainCanvas.height / 2,
        fontSize: 16,
        fontFamily: 'SimHei',
        fill: '#000000'
    });
    mainCanvas.add(text);
    mainCanvas.setActiveObject(text);
    mainCanvas.renderAll();
    handleObjectModified();
}

/**
 * 放大画布
 */
function zoomIn() {
    let zoom = mainCanvas.getZoom();
    zoom = Math.min(zoom * 1.2, 3);
    mainCanvas.setZoom(zoom);
    mainCanvas.renderAll();
}

/**
 * 缩小画布
 */
function zoomOut() {
    let zoom = mainCanvas.getZoom();
    zoom = Math.max(zoom / 1.2, 0.5);
    mainCanvas.setZoom(zoom);
    mainCanvas.renderAll();
}

/**
 * 重置视图
 */
function resetView() {
    mainCanvas.setZoom(1);
    mainCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    mainCanvas.renderAll();
}

/**
 * 处理窗口大小变化
 */
function handleResize() {
    const wrapper = document.getElementById('canvasWrapper');
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;

    mainCanvas.setWidth(width);
    mainCanvas.setHeight(height);

    // 重绘网格
    drawGrid();
    mainCanvas.renderAll();
}

/**
 * 获取画布实例
 */
function getCanvas() {
    return mainCanvas;
}

/**
 * 获取网格组
 */
function getGridGroup() {
    return gridGroup;
}

/**
 * 清空画布（保留网格）
 */
function clearCanvas() {
    const objects = mainCanvas.getObjects();
    objects.forEach(obj => {
        if (obj !== gridGroup) {
            mainCanvas.remove(obj);
        }
    });
    mainCanvas.renderAll();
    AccidentData.canvasData = null;
}

/**
 * 加载画布数据
 * @param {object} canvasData - Fabric.js JSON数据
 */
function loadCanvasData(canvasData) {
    if (canvasData) {
        mainCanvas.loadFromJSON(canvasData, () => {
            // 重新获取网格引用
            const objects = mainCanvas.getObjects();
            gridGroup = objects.find(obj => obj.isGrid);
            mainCanvas.renderAll();
        });
    }
}

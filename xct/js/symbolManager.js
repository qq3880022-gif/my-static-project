/**
 * 图标管理模块
 * 加载、展示、拖拽国标图形符号
 */

let currentCategory = 'vehicles';
let draggingSymbol = null;

// 中文编号序列（甲乙丙丁...）
const CHINESE_LABELS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];

/**
 * 获取指定标签类别已有元素的数量（用于编号）
 */
function _countCategory(canvas, labelCategory) {
    return canvas.getObjects().filter(o => o._labelCategory === labelCategory && o._isMainSymbol).length;
}

/**
 * 生成编号文字
 */
function _makeLabel(category, index) {
    if (category === 'vehicles') return CHINESE_LABELS[index] || `车${index + 1}`;
    if (category === 'collision') return `P${index + 1}`;
    if (category === 'debris') return `S${index + 1}`;
    return '';
}

/**
 * 判断是否需要自动编号的符号
 */
function _needsLabel(symbolId) {
    // 所有 vehicles 分类 + 碰撞点 + 散落物
    const vehicleIds = ['car_top','car_side','bus_top','bus_side','truck_top','truck_side','tractor_top','tractor_side','trailer_top','trailer_side'];
    if (vehicleIds.includes(symbolId)) return 'vehicles';
    if (symbolId === 'collision') return 'collision';
    if (symbolId === 'debris') return 'debris';
    return null;
}

/**
 * 重排指定类别的所有编号
 */
function renumberCategory(labelCategory) {
    const canvas = getCanvas();
    if (!canvas) return;

    // 找到该类别所有主元素，按添加顺序排列
    const objects = canvas.getObjects();
    let index = 0;
    objects.forEach(obj => {
        if (obj._isMainSymbol && obj._labelCategory === labelCategory) {
            const newLabel = _makeLabel(labelCategory, index);
            obj._labelIndex = index;
            // 找到对应的标签文字对象并更新
            const labelObj = objects.find(o => o._isLabel && o._parentId === obj._autoId);
            if (labelObj) {
                labelObj.set('text', newLabel);
            }
            index++;
        }
    });
    canvas.renderAll();
}

/**
 * 初始化图标库
 */
function initSymbolLibrary() {
    renderCategoryTabs();
    loadSymbolsByCategory(currentCategory);
    setupDragEvents();
    setupTabEvents();
}

/**
 * 渲染分类标签
 */
function renderCategoryTabs() {
    const tabsContainer = document.querySelector('.symbol-tabs');
    if (!tabsContainer) return;

    tabsContainer.innerHTML = '';

    Object.keys(SYMBOL_CATEGORIES).forEach(key => {
        const tab = document.createElement('button');
        tab.className = `tab-btn${key === currentCategory ? ' active' : ''}`;
        tab.dataset.category = key;
        tab.textContent = SYMBOL_CATEGORIES[key].name;
        tabsContainer.appendChild(tab);
    });
}

/**
 * 加载指定分类的图标
 */
function loadSymbolsByCategory(category) {
    const grid = document.getElementById('symbolGrid');
    if (!grid) return;

    grid.innerHTML = '';

    const symbols = SYMBOL_CATEGORIES[category]?.symbols || [];

    symbols.forEach(symbol => {
        const item = document.createElement('div');
        item.className = 'symbol-item';
        item.draggable = true;
        item.dataset.symbolId = symbol.id;
        item.dataset.symbolFile = symbol.file;
        item.dataset.symbolName = symbol.name;
        item.dataset.symbolCategory = category;
        item.title = symbol.name;

        const img = document.createElement('img');
        // 使用内嵌base64国标图片（不依赖外部文件，兼容手机）
        img.src = SYMBOL_BASE64[symbol.file] || `图形符号/${symbol.file}`;
        img.alt = symbol.name;
        img.draggable = false;

        const label = document.createElement('span');
        label.className = 'symbol-label';
        label.textContent = symbol.name;

        item.appendChild(img);
        item.appendChild(label);
        grid.appendChild(item);
    });
}

/**
 * 设置拖拽事件
 */
function setupDragEvents() {
    const grid = document.getElementById('symbolGrid');
    const canvasWrapper = document.getElementById('canvasWrapper');

    // === 桌面端拖拽 ===
    grid.addEventListener('dragstart', (e) => {
        const item = e.target.closest('.symbol-item');
        if (item) {
            draggingSymbol = {
                id: item.dataset.symbolId,
                file: item.dataset.symbolFile,
                name: item.dataset.symbolName,
                category: item.dataset.symbolCategory
            };
            e.dataTransfer.effectAllowed = 'copy';
            e.dataTransfer.setData('text/plain', JSON.stringify(draggingSymbol));
        }
    });

    grid.addEventListener('dragend', () => {
        draggingSymbol = null;
    });

    canvasWrapper.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    });

    canvasWrapper.addEventListener('drop', (e) => {
        e.preventDefault();

        const canvas = getCanvas();
        if (!canvas) return;

        let symbolData = null;
        try {
            symbolData = JSON.parse(e.dataTransfer.getData('text/plain'));
        } catch (err) {
            return;
        }
        if (!symbolData) return;

        const rect = canvasWrapper.getBoundingClientRect();
        const x = (e.clientX - rect.left) / canvas.getZoom();
        const y = (e.clientY - rect.top) / canvas.getZoom();

        addSymbolToCanvas(symbolData, x, y);
    });

    // === 移动端触摸拖拽 ===
    setupTouchDrag();

    // === 点击添加（备用方案） ===
    grid.addEventListener('click', (e) => {
        const item = e.target.closest('.symbol-item');
        if (item) {
            const symbolData = {
                id: item.dataset.symbolId,
                file: item.dataset.symbolFile,
                name: item.dataset.symbolName,
                category: item.dataset.symbolCategory
            };
            const canvas = getCanvas();
            if (canvas) {
                // 添加到画布中央
                const x = canvas.width / 2;
                const y = canvas.height / 2;
                addSymbolToCanvas(symbolData, x, y);
            }
        }
    });
}

/**
 * 设置触摸拖拽（移动端）
 */
function setupTouchDrag() {
    const grid = document.getElementById('symbolGrid');
    const canvasWrapper = document.getElementById('canvasWrapper');
    let touchStartItem = null;
    let touchClone = null;

    grid.addEventListener('touchstart', (e) => {
        const item = e.target.closest('.symbol-item');
        if (item) {
            touchStartItem = item;
            // 长按后创建克隆
            const touch = e.touches[0];
            touchClone = item.cloneNode(true);
            touchClone.style.position = 'fixed';
            touchClone.style.left = (touch.clientX - 25) + 'px';
            touchClone.style.top = (touch.clientY - 25) + 'px';
            touchClone.style.width = '50px';
            touchClone.style.height = '50px';
            touchClone.style.opacity = '0.7';
            touchClone.style.zIndex = '9999';
            touchClone.style.pointerEvents = 'none';
            document.body.appendChild(touchClone);
        }
    }, { passive: true });

    grid.addEventListener('touchmove', (e) => {
        if (touchClone && e.touches.length === 1) {
            const touch = e.touches[0];
            touchClone.style.left = (touch.clientX - 25) + 'px';
            touchClone.style.top = (touch.clientY - 25) + 'px';
            e.preventDefault();
        }
    }, { passive: false });

    grid.addEventListener('touchend', (e) => {
        if (touchStartItem && touchClone) {
            const canvas = getCanvas();
            const touch = e.changedTouches[0];
            const rect = canvasWrapper.getBoundingClientRect();

            if (touch.clientX >= rect.left && touch.clientX <= rect.right &&
                touch.clientY >= rect.top && touch.clientY <= rect.bottom) {

                const symbolData = {
                    id: touchStartItem.dataset.symbolId,
                    file: touchStartItem.dataset.symbolFile,
                    name: touchStartItem.dataset.symbolName,
                    category: touchStartItem.dataset.symbolCategory
                };

                const x = (touch.clientX - rect.left) / canvas.getZoom();
                const y = (touch.clientY - rect.top) / canvas.getZoom();

                addSymbolToCanvas(symbolData, x, y);
            }

            if (touchClone && touchClone.parentNode) {
                touchClone.parentNode.removeChild(touchClone);
            }
        }

        touchStartItem = null;
        touchClone = null;
    });
}

/**
 * 添加图标到画布
 */
function addSymbolToCanvas(symbolData, x, y) {
    const canvas = getCanvas();
    if (!canvas) return;

    // 使用内嵌base64国标图片
    const imgPath = SYMBOL_BASE64[symbolData.file] || `图形符号/${symbolData.file}`;

    fabric.Image.fromURL(imgPath, (img) => {
        if (!img || !img.width) {
            console.warn('图标加载失败:', symbolData.name);
            return;
        }

        // 根据图片原始大小设置合适的缩放（保持图片完整显示）
        const maxSize = 60;
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);

        img.set({
            left: x - (img.width * scale) / 2,
            top: y - (img.height * scale) / 2,
            scaleX: scale,
            scaleY: scale,
            hasControls: true,
            hasBorders: true,
            selectable: true
        });

        img.symbolId = symbolData.id;
        img.symbolName = symbolData.name;
        img.symbolCategory = symbolData.category;

        // 自动编号逻辑
        const labelCategory = _needsLabel(symbolData.id);
        if (labelCategory) {
            const autoId = 'sym_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
            img._isMainSymbol = true;
            img._labelCategory = labelCategory;
            img._autoId = autoId;
            const idx = _countCategory(canvas, labelCategory);
            img._labelIndex = idx;
            const labelText = _makeLabel(labelCategory, idx);

            canvas.add(img);

            // 创建标签文字
            const isVehicle = (labelCategory === 'vehicles');
            const fontSize = isVehicle ? 18 : 14;
            const label = new fabric.Text(labelText, {
                fontSize: fontSize,
                fontFamily: 'SimHei, Microsoft YaHei, sans-serif',
                fontWeight: 'bold',
                fill: '#000',
                textAlign: 'center',
                originX: 'center',
                originY: 'center',
                selectable: false,
                evented: false,
                _isLabel: true,
                _parentId: autoId,
                _labelCategory: labelCategory
            });

            if (isVehicle) {
                // 车辆：标在车身内中心，文字跟随车头方向（左转90°）
                const center = img.getCenterPoint();
                label.set({
                    left: center.x,
                    top: center.y,
                    angle: (img.angle || 0) - 90
                });
            } else {
                // 碰撞点/散落物：标在右上角旁边
                const center = img.getCenterPoint();
                label.set({
                    left: center.x + (img.width * scale) / 2 + 10,
                    top: center.y - (img.height * scale) / 2
                });
            }

            canvas.add(label);

            // 监听主元素移动，同步标签位置
            img.on('moving', function () {
                _syncLabel(this, label, isVehicle);
            });
            img.on('rotating', function () {
                _syncLabel(this, label, isVehicle);
            });
            img.on('scaling', function () {
                _syncLabel(this, label, isVehicle);
            });

        } else {
            canvas.add(img);
        }

        canvas.setActiveObject(img);
        canvas.renderAll();

        AccidentData.canvasData = canvas.toJSON();
        quickSave();
    }, { crossOrigin: 'anonymous' });
}

/**
 * 同步标签位置到主元素
 */
function _syncLabel(mainObj, labelObj, isVehicle) {
    const center = mainObj.getCenterPoint();
    const scale = mainObj.scaleX || 1;
    if (isVehicle) {
        labelObj.set({
            left: center.x,
            top: center.y,
            angle: (mainObj.angle || 0) - 90
        });
    } else {
        labelObj.set({
            left: center.x + (mainObj.width * scale) / 2 + 10,
            top: center.y - (mainObj.height * scale) / 2
        });
    }
    labelObj.setCoords();
}

/**
 * 设置分类切换事件
 */
function setupTabEvents() {
    const tabsContainer = document.querySelector('.symbol-tabs');

    tabsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('tab-btn')) {
            tabsContainer.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            e.target.classList.add('active');

            const category = e.target.dataset.category;
            currentCategory = category;
            loadSymbolsByCategory(category);
        }
    });
}

/**
 * 切换图标库面板
 */
function toggleSymbolPanel() {
    const content = document.getElementById('symbolPanelContent');
    const icon = document.getElementById('symbolPanelIcon');

    if (content.style.display === 'none' || content.style.display === '') {
        content.style.display = 'block';
        icon.textContent = '▲';
    } else {
        content.style.display = 'none';
        icon.textContent = '▼';
    }
}

/**
 * 获取画布上的所有图标信息
 */
function getCanvasSymbols() {
    const canvas = getCanvas();
    if (!canvas) return [];

    const symbols = [];
    canvas.getObjects().forEach(obj => {
        if (obj.symbolId) {
            symbols.push({
                id: obj.symbolId,
                name: obj.symbolName,
                category: obj.symbolCategory,
                left: obj.left,
                top: obj.top,
                angle: obj.angle,
                scaleX: obj.scaleX,
                scaleY: obj.scaleY
            });
        }
    });

    return symbols;
}

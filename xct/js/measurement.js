/**
 * 测距标注模块
 * 基准线/基准点设置、自动测距、三角定位
 * 符合 GA/T 49-2019 标准
 */

// ==================== 全局状态 ====================
let measureState = {
    baselineX: null,
    baselineLabel: '',
    originX: null,
    originY: null,
    isSettingOrigin: false,
    isAddingLine: false,
    addLineFirstPoint: null,
    addLineFirstDesc: '',
    wizardStep: 0
};
let measureObjects = [];
let baselineCanvasObj = null;
let originCanvasObj = null;

// ==================== 向导流程 ====================

/**
 * 启动测距标注向导
 */
function startMeasurementWizard() {
    const canvas = getCanvas();
    if (!canvas) return;

    const road = getRoadGroup();
    if (!road) {
        alert('请先生成道路');
        return;
    }

    const hasSymbols = canvas.getObjects().some(o => o._isMainSymbol);
    if (!hasSymbols) {
        alert('请先在画布上放置车辆/碰撞点等元素');
        return;
    }

    clearAllMeasurements();
    measureState.wizardStep = 1;
    document.getElementById('baselineModal').style.display = 'flex';
}

/**
 * 确认基准线选择
 */
function confirmBaseline() {
    const option = document.getElementById('baselineSelect').value;
    const result = getBaselineXFromRoad(option);
    if (result === null) {
        alert('无法计算基准线位置，请检查道路设置');
        return;
    }
    document.getElementById('baselineModal').style.display = 'none';
    setBaseline(result.x, result.label);
}

/**
 * 取消测距向导
 */
function cancelMeasurement() {
    document.getElementById('baselineModal').style.display = 'none';
    measureState.wizardStep = 0;
    measureState.isSettingOrigin = false;
    hideMeasureHint();
    const canvas = getCanvas();
    if (canvas) canvas.defaultCursor = 'default';
}

/**
 * 设置基准线
 */
function setBaseline(x, label) {
    const canvas = getCanvas();
    if (!canvas) return;

    if (baselineCanvasObj) {
        baselineCanvasObj.forEach(o => canvas.remove(o));
    }

    const h = canvas.height;
    const line = new fabric.Line([x, 0, x, h * 2], {
        stroke: '#0066cc',
        strokeWidth: 2,
        strokeDashArray: [10, 5],
        selectable: true,
        hasControls: true,
        hasBorders: true,
        lockUniScaling: true,
        lockRotation: true,
        lockY: true,
        _isMeasureBase: true
    });

    const text = new fabric.Text('基准线', {
        left: x + 5,
        top: 5,
        fontSize: 12,
        fontFamily: 'SimHei, Microsoft YaHei, sans-serif',
        fill: '#0066cc',
        selectable: false,
        evented: false,
        _isMeasureBase: true
    });

    // 添加移动事件监听器
    line.on('moving', function() {
        // 更新基准线X坐标
        const newX = this.left;
        measureState.baselineX = newX;
        
        // 更新文字位置
        text.set('left', newX + 5);
        text.setCoords();
        
        // 重新生成测量线
        regenerateAllMeasures();
        
        canvas.renderAll();
    });

    baselineCanvasObj = [line, text];
    canvas.add(line, text);
    canvas.renderAll();

    measureState.baselineX = x;
    measureState.baselineLabel = label;

    enterOriginClickMode();
}

/**
 * 进入基准点点击模式
 */
function enterOriginClickMode() {
    measureState.wizardStep = 2;
    measureState.isSettingOrigin = true;
    const canvas = getCanvas();
    if (canvas) canvas.defaultCursor = 'crosshair';
    showMeasureHint('第2步：请在画布上点击设置基准点位置');
}

/**
 * 画布点击事件处理（由 canvas.js 调用）
 */
function handleCanvasClick(opt) {
    const canvas = getCanvas();
    if (!canvas) return;

    if (measureState.isSettingOrigin) {
        const point = canvas.getPointer(opt.e);
        setOriginPoint(point.x, point.y);
        measureState.isSettingOrigin = false;
        canvas.defaultCursor = 'default';
        hideMeasureHint();
        generateAllMeasurements();
        return;
    }

    if (measureState.isAddingLine) {
        handleAddLineClick(opt);
        return;
    }
}

/**
 * 设置基准点
 */
function setOriginPoint(x, y) {
    const canvas = getCanvas();
    if (!canvas) return;

    if (originCanvasObj) {
        canvas.remove(originCanvasObj);
    }

    const size = 12;
    const elements = [
        new fabric.Line([x - size, y, x + size, y], {
            stroke: '#cc0000', strokeWidth: 2
        }),
        new fabric.Line([x, y - size, x, y + size], {
            stroke: '#cc0000', strokeWidth: 2
        }),
        new fabric.Circle({
            left: x - 6, top: y - 6, radius: 6,
            fill: 'transparent', stroke: '#cc0000', strokeWidth: 1.5
        }),
        new fabric.Text('基准点', {
            left: x + 10, top: y - 16,
            fontSize: 11,
            fontFamily: 'SimHei, Microsoft YaHei, sans-serif',
            fill: '#cc0000'
        })
    ];

    originCanvasObj = new fabric.Group(elements, {
        selectable: true,
        hasControls: true,
        hasBorders: true,
        lockUniScaling: true,
        lockRotation: true,
        _isMeasureBase: true
    });

    // 添加移动事件监听器
    originCanvasObj.on('moving', function() {
        // 更新基准点坐标
        const newX = this.left;
        const newY = this.top;
        measureState.originX = newX;
        measureState.originY = newY;
        
        // 重新生成测量线
        regenerateAllMeasures();
        
        canvas.renderAll();
    });

    canvas.add(originCanvasObj);
    canvas.renderAll();

    measureState.originX = x;
    measureState.originY = y;
}

// ==================== 自动标注生成 ====================

/**
 * 生成所有测距标注
 */
function generateAllMeasurements() {
    const canvas = getCanvas();
    if (!canvas) return;

    measureState.wizardStep = 3;
    clearMeasureLines();

    const symbols = canvas.getObjects().filter(o => o._isMainSymbol);
    symbols.forEach(obj => {
        const cat = obj._labelCategory;
        if (cat === 'collision') generateCollisionMeasures(obj);
        else if (cat === 'debris') generateDebrisMeasures(obj);
        else if (cat === 'vehicles') generateVehicleMeasures(obj);
    });

    canvas.renderAll();
    showMeasureHint('标注完成！可双击距离文字修改，工具栏可添加/删除连线');
    setTimeout(hideMeasureHint, 3000);

    // 显示工具栏额外按钮
    showMeasureToolbar();
}

/**
 * 重新生成所有测量线
 * 当基准线或基准点移动时调用
 */
function regenerateAllMeasures() {
    const canvas = getCanvas();
    if (!canvas) return;

    clearMeasureLines();

    const symbols = canvas.getObjects().filter(o => o._isMainSymbol);
    symbols.forEach(obj => {
        const cat = obj._labelCategory;
        if (cat === 'collision') generateCollisionMeasures(obj);
        else if (cat === 'debris') generateDebrisMeasures(obj);
        else if (cat === 'vehicles') generateVehicleMeasures(obj);
    });

    canvas.renderAll();
}

/**
 * 碰撞点标注：1条线→基准点
 */
function generateCollisionMeasures(obj) {
    if (measureState.originX === null) return;
    const center = obj.getCenterPoint();
    const labelObj = _findLabelForSymbol(obj);
    const name = labelObj ? labelObj.text : (obj.symbolName || '碰撞点');

    const distPx = _distance(center.x, center.y, measureState.originX, measureState.originY);
    const distCm = _pxToCm(distPx);

    drawDimensionLine(
        center, { x: measureState.originX, y: measureState.originY },
        distCm, { fromDesc: name, toDesc: '基准点' }
    );
}

/**
 * 散落物标注：2条线（⊥基准线 + →基准点）
 */
function generateDebrisMeasures(obj) {
    const center = obj.getCenterPoint();
    const labelObj = _findLabelForSymbol(obj);
    const name = labelObj ? labelObj.text : (obj.symbolName || '散落物');

    // 到基准线
    if (measureState.baselineX !== null) {
        const distPx = Math.abs(center.x - measureState.baselineX);
        const distCm = _pxToCm(distPx);
        drawDimensionLine(
            center, { x: measureState.baselineX, y: center.y },
            distCm, { fromDesc: name, toDesc: '基准线' }
        );
    }

    // 到基准点
    if (measureState.originX !== null) {
        const distPx = _distance(center.x, center.y, measureState.originX, measureState.originY);
        const distCm = _pxToCm(distPx);
        drawDimensionLine(
            center, { x: measureState.originX, y: measureState.originY },
            distCm, { fromDesc: name, toDesc: '基准点' }
        );
    }
}

/**
 * 车辆标注：3条线（左前轮、右前轮、右后轮 ⊥基准线）
 */
function generateVehicleMeasures(obj) {
    if (measureState.baselineX === null) return;

    const corners = getVehicleCorners(obj);
    const labelObj = _findLabelForSymbol(obj);
    const name = labelObj ? labelObj.text : (obj.symbolName || '车');

    const points = [
        { pt: corners.leftFront, desc: name + '左前' },
        { pt: corners.rightFront, desc: name + '右前' },
        { pt: corners.rightRear, desc: name + '右后' }
    ];

    points.forEach(({ pt, desc }) => {
        const distPx = Math.abs(pt.x - measureState.baselineX);
        const distCm = _pxToCm(distPx);
        drawDimensionLine(
            pt, { x: measureState.baselineX, y: pt.y },
            distCm, { fromDesc: desc, toDesc: '基准线' }
        );
    });
}

/**
 * 计算车辆四个角点的画布坐标
 */
function getVehicleCorners(imgObj) {
    const center = imgObj.getCenterPoint();
    const w = (imgObj.width * (imgObj.scaleX || 1)) / 2;
    const h = (imgObj.height * (imgObj.scaleY || 1)) / 2;
    const rad = ((imgObj.angle || 0)) * Math.PI / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);

    function transform(lx, ly) {
        return {
            x: center.x + lx * cosA - ly * sinA,
            y: center.y + lx * sinA + ly * cosA
        };
    }

    return {
        leftFront: transform(-w, -h),
        rightFront: transform(w, -h),
        leftRear: transform(-w, h),
        rightRear: transform(w, h)
    };
}

// ==================== 标注线绘制 ====================

/**
 * 绘制标注线（GA/T 49-2019 样式）
 */
function drawDimensionLine(p1, p2, distCm, options) {
    const canvas = getCanvas();
    if (!canvas) return null;

    const id = 'dim_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    const roundedDist = Math.round(distCm);

    // 主线
    const mainLine = new fabric.Line([p1.x, p1.y, p2.x, p2.y], {
        stroke: '#000',
        strokeWidth: 1,
        selectable: false,
        evented: false,
        _isMeasurement: true,
        _measureId: id
    });

    // 端部短横线（垂直于主线方向）
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    const perpX = len > 0 ? (-dy / len) * 5 : 0;
    const perpY = len > 0 ? (dx / len) * 5 : 5;

    const endA = new fabric.Line(
        [p1.x - perpX, p1.y - perpY, p1.x + perpX, p1.y + perpY],
        { stroke: '#000', strokeWidth: 1, selectable: false, evented: false, _isMeasurement: true, _measureId: id }
    );

    const endB = new fabric.Line(
        [p2.x - perpX, p2.y - perpY, p2.x + perpX, p2.y + perpY],
        { stroke: '#000', strokeWidth: 1, selectable: false, evented: false, _isMeasurement: true, _measureId: id }
    );

    // 距离文字（可编辑）
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    // 保持文字可读（不倒着）
    const textAngle = (angle > 90 || angle < -90) ? angle + 180 : angle;

    const dimText = new fabric.IText(roundedDist + 'cm', {
        left: midX,
        top: midY - 8,
        fontSize: 11,
        fontFamily: 'SimHei, Microsoft YaHei, sans-serif',
        fill: '#000',
        backgroundColor: 'rgba(255,255,255,0.85)',
        originX: 'center',
        originY: 'center',
        angle: textAngle,
        selectable: true,
        evented: true,
        hasControls: false,
        hasBorders: false,
        lockMovementX: true,
        lockMovementY: true,
        _isMeasurement: true,
        _isDimText: true,
        _measureId: id
    });

    // 双击编辑后标记为手动值
    dimText.on('changed', function () {
        const record = measureObjects.find(m => m.id === id);
        if (record) record.manual = true;
    });

    canvas.add(mainLine, endA, endB, dimText);

    const record = {
        id: id,
        line: mainLine,
        endA: endA,
        endB: endB,
        text: dimText,
        p1: { ...p1 },
        p2: { ...p2 },
        distCm: roundedDist,
        manual: false,
        fromDesc: options.fromDesc || '',
        toDesc: options.toDesc || ''
    };
    measureObjects.push(record);
    return record;
}

// ==================== 手动增删连线 ====================

/**
 * 开始手动添加连线
 */
function startAddLine() {
    if (measureState.wizardStep < 3) {
        alert('请先完成标尺生成');
        return;
    }
    measureState.isAddingLine = true;
    measureState.addLineFirstPoint = null;
    measureState.addLineFirstDesc = '';
    const canvas = getCanvas();
    if (canvas) canvas.defaultCursor = 'crosshair';
    showMeasureHint('点击第一个位置或元素');
}

/**
 * 处理手动添加连线的点击
 */
function handleAddLineClick(opt) {
    const canvas = getCanvas();
    if (!canvas) return;

    const pointer = canvas.getPointer(opt.e);

    // 检查是否点中了带编号的元素，吸附到中心
    let clickPoint = { x: pointer.x, y: pointer.y };
    let desc = `(${Math.round(pointer.x)},${Math.round(pointer.y)})`;

    const target = canvas.findTarget(opt.e, false);
    if (target && target._isMainSymbol) {
        const center = target.getCenterPoint();
        clickPoint = { x: center.x, y: center.y };
        const labelObj = _findLabelForSymbol(target);
        desc = labelObj ? labelObj.text : (target.symbolName || '元素');
    }

    if (!measureState.addLineFirstPoint) {
        measureState.addLineFirstPoint = clickPoint;
        measureState.addLineFirstDesc = desc;
        showMeasureHint('点击第二个位置或元素');
    } else {
        const p1 = measureState.addLineFirstPoint;
        const p2 = clickPoint;
        const distPx = _distance(p1.x, p1.y, p2.x, p2.y);
        const distCm = _pxToCm(distPx);

        drawDimensionLine(p1, p2, distCm, {
            fromDesc: measureState.addLineFirstDesc,
            toDesc: desc
        });

        measureState.isAddingLine = false;
        measureState.addLineFirstPoint = null;
        canvas.defaultCursor = 'default';
        hideMeasureHint();
        canvas.renderAll();
    }
}

/**
 * 删除选中的标注线
 */
function deleteMeasureLine() {
    const canvas = getCanvas();
    if (!canvas) return;

    const active = canvas.getActiveObject();
    if (!active || !active._isDimText) {
        alert('请先选中要删除的标注文字');
        return;
    }

    const mid = active._measureId;
    const record = measureObjects.find(m => m.id === mid);
    if (record) {
        canvas.remove(record.line);
        canvas.remove(record.endA);
        canvas.remove(record.endB);
        canvas.remove(record.text);
        measureObjects = measureObjects.filter(m => m.id !== mid);
        canvas.discardActiveObject();
        canvas.renderAll();
    }
}

// ==================== 清除 ====================

/**
 * 清除所有标注线（保留基准线/基准点）
 */
function clearMeasureLines() {
    const canvas = getCanvas();
    if (!canvas) return;

    measureObjects.forEach(m => {
        canvas.remove(m.line);
        canvas.remove(m.endA);
        canvas.remove(m.endB);
        canvas.remove(m.text);
    });
    measureObjects = [];
}

/**
 * 清除所有测距相关对象
 */
function clearAllMeasurements() {
    const canvas = getCanvas();
    if (!canvas) return;

    clearMeasureLines();

    if (baselineCanvasObj) {
        baselineCanvasObj.forEach(o => canvas.remove(o));
        baselineCanvasObj = null;
    }
    if (originCanvasObj) {
        canvas.remove(originCanvasObj);
        originCanvasObj = null;
    }

    measureState.baselineX = null;
    measureState.originX = null;
    measureState.originY = null;
    measureState.wizardStep = 0;
    measureState.isSettingOrigin = false;
    measureState.isAddingLine = false;

    hideMeasureToolbar();
    canvas.renderAll();
}

// ==================== 三角定位 ====================

/**
 * 显示三角定位对话框
 */
function showTriangulation() {
    const canvas = getCanvas();
    if (!canvas) return;

    if (measureState.wizardStep < 3) {
        alert('请先完成标尺生成');
        return;
    }

    const active = canvas.getActiveObject();
    if (!active || !active._isMainSymbol) {
        alert('请先选中一个车辆/碰撞点/散落物');
        return;
    }

    document.getElementById('triDistBaseline').value = '';
    document.getElementById('triDistOrigin').value = '';
    document.getElementById('triThirdSide').textContent = '--';

    // 实时计算第三边
    const calcThird = () => {
        const a = parseFloat(document.getElementById('triDistBaseline').value) || 0;
        const b = parseFloat(document.getElementById('triDistOrigin').value) || 0;
        if (a > 0 && b > 0) {
            const c = Math.round(Math.sqrt(a * a + b * b));
            document.getElementById('triThirdSide').textContent = c;
        } else {
            document.getElementById('triThirdSide').textContent = '--';
        }
    };
    document.getElementById('triDistBaseline').oninput = calcThird;
    document.getElementById('triDistOrigin').oninput = calcThird;

    document.getElementById('triangleModal').style.display = 'flex';
}

/**
 * 关闭三角定位
 */
function closeTriangle() {
    document.getElementById('triangleModal').style.display = 'none';
}

/**
 * 执行三角定位
 */
function doTriangulate(mode) {
    const canvas = getCanvas();
    if (!canvas) return;

    const active = canvas.getActiveObject();
    if (!active || !active._isMainSymbol) return;

    const distBaselineCm = parseFloat(document.getElementById('triDistBaseline').value);
    const distOriginCm = parseFloat(document.getElementById('triDistOrigin').value);

    if (!distBaselineCm || !distOriginCm) {
        alert('请输入两条边的距离');
        return;
    }

    const center = active.getCenterPoint();
    const labelObj = _findLabelForSymbol(active);
    const name = labelObj ? labelObj.text : (active.symbolName || '元素');

    if (mode === 'move' && measureState.baselineX !== null && measureState.originX !== null) {
        // 根据距离计算新位置
        const distBaselinePx = _cmToPx(distBaselineCm);
        const distOriginPx = _cmToPx(distOriginCm);

        // 元素在基准线哪一侧？保持原来的方向
        const side = center.x < measureState.baselineX ? -1 : 1;
        const newX = measureState.baselineX + side * distBaselinePx;

        // 用勾股定理算Y
        const dxFromOrigin = newX - measureState.originX;
        const dySquared = distOriginPx * distOriginPx - dxFromOrigin * dxFromOrigin;

        if (dySquared < 0) {
            alert('输入的距离数据矛盾，无法构成三角形');
            return;
        }

        const dy = Math.sqrt(dySquared);
        // Y方向：保持原来的方向
        const sideY = center.y < measureState.originY ? -1 : 1;
        const newY = measureState.originY + sideY * dy;

        // 移动元素
        const offsetX = newX - center.x;
        const offsetY = newY - center.y;
        active.set({
            left: active.left + offsetX,
            top: active.top + offsetY
        });
        active.setCoords();

        // 同步标签
        const lbl = canvas.getObjects().find(o => o._isLabel && o._parentId === active._autoId);
        if (lbl) {
            const isVehicle = active._labelCategory === 'vehicles';
            _syncLabel(active, lbl, isVehicle);
        }
    }

    // 画三条标注线
    const newCenter = active.getCenterPoint();

    // 到基准线
    if (measureState.baselineX !== null) {
        drawDimensionLine(
            newCenter, { x: measureState.baselineX, y: newCenter.y },
            distBaselineCm, { fromDesc: name, toDesc: '基准线' }
        );
    }

    // 到基准点
    if (measureState.originX !== null) {
        drawDimensionLine(
            newCenter, { x: measureState.originX, y: measureState.originY },
            distOriginCm, { fromDesc: name, toDesc: '基准点' }
        );
    }

    // 第三边：基准点到基准线上投影点
    if (measureState.baselineX !== null && measureState.originX !== null) {
        const thirdCm = Math.round(Math.sqrt(distBaselineCm * distBaselineCm + distOriginCm * distOriginCm));
        drawDimensionLine(
            { x: measureState.originX, y: measureState.originY },
            { x: measureState.baselineX, y: newCenter.y },
            thirdCm, { fromDesc: '基准点', toDesc: '基准线投影点' }
        );
    }

    canvas.renderAll();
    closeTriangle();
}

// ==================== 基准线坐标计算 ====================

/**
 * 从道路配置计算基准线X坐标
 */
function getBaselineXFromRoad(option) {
    const canvas = getCanvas();
    const road = getRoadGroup();
    if (!canvas || !road) return null;

    const config = road.roadConfig;
    if (!config) return null;

    const scale = ROAD_CONFIG.scale;
    const { sections, totalWidth } = buildRoadSections(config, scale);

    // 计算道路内各线的绝对X坐标
    // roadGroup 是 fabric.Group，内部坐标相对于组中心
    // 用 roadGroup 的实际画布位置来推算
    const groupCenter = road.getCenterPoint();
    // 使用当前道路的实际宽度，而非原始配置宽度
    const currentRoadWidth = road.width;
    const scaleFactor = currentRoadWidth / totalWidth;
    const groupLeft = groupCenter.x - (currentRoadWidth / 2);

    let x, label;

    if (option === 'auto') {
        // 应急车道左侧线
        const emergencySection = sections.find(s => s.type === 'emergency');
        if (emergencySection) {
            x = groupLeft + (emergencySection.leftX * scaleFactor);
            label = '应急车道左侧线';
        } else {
            // 没有应急车道，用最右侧车道右边线
            const lanes = sections.filter(s => s.type === 'lane');
            if (lanes.length > 0) {
                const lastLane = lanes[lanes.length - 1];
                x = groupLeft + ((lastLane.leftX + lastLane.width) * scaleFactor);
                label = '最右车道右边线';
            } else {
                return null;
            }
        }
    } else if (option === 'lane_right') {
        const lanes = sections.filter(s => s.type === 'lane');
        if (lanes.length > 0) {
            const lastLane = lanes[lanes.length - 1];
            x = groupLeft + ((lastLane.leftX + lastLane.width) * scaleFactor);
            label = '最右车道右边线';
        } else {
            return null;
        }
    } else if (option === 'lane_left') {
        const lanes = sections.filter(s => s.type === 'lane');
        if (lanes.length > 0) {
            x = groupLeft + (lanes[0].leftX * scaleFactor);
            label = '最左车道左边线';
        } else {
            return null;
        }
    } else {
        return null;
    }

    return { x, label };
}

// ==================== 数据导出 ====================

/**
 * 获取测距数据摘要（用于说明生成）
 */
function getMeasurementSummary() {
    return measureObjects.map(m => ({
        from: m.fromDesc,
        to: m.toDesc,
        distance: (m.manual ? m.text.text : m.distCm + 'cm')
    }));
}

// ==================== 工具栏显示/隐藏 ====================

/**
 * 显示测距工具栏按钮
 */
function showMeasureToolbar() {
    let toolbar = document.getElementById('measureToolbar');
    if (!toolbar) {
        const canvasToolbar = document.querySelector('.canvas-toolbar');
        if (!canvasToolbar) return;

        const sep = document.createElement('span');
        sep.style.cssText = 'width:1px;height:20px;background:#999;margin:0 3px;';
        sep.id = 'measureSep';

        const addBtn = document.createElement('button');
        addBtn.className = 'tool-btn';
        addBtn.textContent = '添加连线';
        addBtn.onclick = startAddLine;

        const clearBtn = document.createElement('button');
        clearBtn.className = 'tool-btn';
        clearBtn.textContent = '清除标注';
        clearBtn.onclick = clearAllMeasurements;

        toolbar = document.createElement('span');
        toolbar.id = 'measureToolbar';
        toolbar.appendChild(sep);
        toolbar.appendChild(addBtn);
        toolbar.appendChild(clearBtn);
        canvasToolbar.appendChild(toolbar);
    }
    toolbar.style.display = 'inline';
}

/**
 * 隐藏测距工具栏按钮
 */
function hideMeasureToolbar() {
    const toolbar = document.getElementById('measureToolbar');
    if (toolbar) toolbar.style.display = 'none';
}

// ==================== 提示条 ====================

function showMeasureHint(msg) {
    const hint = document.getElementById('measureHint');
    if (hint) {
        hint.textContent = msg;
        hint.style.display = 'block';
    }
}

function hideMeasureHint() {
    const hint = document.getElementById('measureHint');
    if (hint) hint.style.display = 'none';
}

// ==================== 工具函数 ====================

function _pxToCm(px) {
    return (px / ROAD_CONFIG.scale) * 100;
}

function _cmToPx(cm) {
    return (cm / 100) * ROAD_CONFIG.scale;
}

function _distance(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
}

/**
 * 查找某个主元素的编号标签
 */
function _findLabelForSymbol(obj) {
    if (!obj._autoId) return null;
    const canvas = getCanvas();
    if (!canvas) return null;
    return canvas.getObjects().find(o => o._isLabel && o._parentId === obj._autoId);
}

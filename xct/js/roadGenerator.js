/**
 * 道路生成模块
 * 生成竖向高速公路道路模板（直线/右转弯/直线+右转弯）
 * 参考：直线图.png、右转弯图.png、直线+右转弯图.png
 */

let roadGroup = null;

/**
 * 获取车道名称
 */
function getLaneNames(count) {
    if (count === 2) return ['快车道', '主车道'];
    if (count === 3) return ['快车道', '中间车道', '主车道'];
    const names = [];
    for (let i = 0; i < count; i++) names.push(`第${i + 1}车道`);
    return names;
}

/**
 * 构建道路截面结构（从左到右的各个区段）
 * 返回 { sections, totalWidth, boundaryXs }
 */
function buildRoadSections(config, scale) {
    const { lanes, laneWidth, emergencyLane, shoulder, guardrail } = config;
    const laneWidthPx = laneWidth * scale;
    const sections = [];
    const boundaries = []; // 实线边界的X位置
    let x = 0;

    // 左侧护栏
    if (guardrail.enabled && (guardrail.sides === 'left' || guardrail.sides === 'both')) {
        sections.push({ type: 'guardrail', leftX: x, width: 12, side: 'left' });
        x += 12;
    }

    // 左侧路肩
    if (shoulder.enabled && (shoulder.sides === 'left' || shoulder.sides === 'both')) {
        const w = shoulder.width * scale;
        boundaries.push(x);
        sections.push({
            type: 'shoulder', leftX: x, width: w,
            label: '路肩', widthM: shoulder.width,
            widthLabel: `${Math.round(shoulder.width * 100)}cm`
        });
        x += w;
    }

    // 主车道
    const laneNames = getLaneNames(lanes);
    for (let i = 0; i < lanes; i++) {
        boundaries.push(x);
        sections.push({
            type: 'lane', leftX: x, width: laneWidthPx,
            label: laneNames[i], widthM: laneWidth,
            widthLabel: `${Math.round(laneWidth * 100)}cm`,
            hasDash: true
        });
        x += laneWidthPx;
    }
    boundaries.push(x); // 最后一条车道右边界

    // 右侧应急车道
    if (emergencyLane.enabled && (emergencyLane.sides === 'right' || emergencyLane.sides === 'both')) {
        const w = emergencyLane.width * scale;
        sections.push({
            type: 'emergency', leftX: x, width: w,
            label: '应急车道', widthM: emergencyLane.width,
            widthLabel: `${Math.round(emergencyLane.width * 100)}cm`,
            hasDash: false
        });
        x += w;
        boundaries.push(x);
    }

    // 左侧应急车道
    if (emergencyLane.enabled && (emergencyLane.sides === 'left' || emergencyLane.sides === 'both') && emergencyLane.sides !== 'right') {
        // 已在上方处理
    }

    // 右侧路肩
    if (shoulder.enabled && (shoulder.sides === 'right' || shoulder.sides === 'both')) {
        const w = shoulder.width * scale;
        sections.push({
            type: 'shoulder', leftX: x, width: w,
            label: '路肩', widthM: shoulder.width,
            widthLabel: `${Math.round(shoulder.width * 100)}cm`
        });
        x += w;
        boundaries.push(x);
    }

    // 右侧护栏
    if (guardrail.enabled && (guardrail.sides === 'right' || guardrail.sides === 'both')) {
        sections.push({ type: 'guardrail', leftX: x, width: 12, side: 'right' });
        x += 12;
    }

    return { sections, totalWidth: x, boundaries };
}

/**
 * 生成道路
 */
function generateRoad(config) {
    const canvas = getCanvas();
    if (!canvas) return;

    if (roadGroup) {
        canvas.remove(roadGroup);
        roadGroup = null;
    }

    const scale = ROAD_CONFIG.scale;
    const { sections, totalWidth } = buildRoadSections(config, scale);

    const cw = canvas.width;
    const ch = canvas.height;
    const roadTopY = 0;
    const roadBottomY = ch - 30;
    const offsetX = (cw - totalWidth) / 2;

    const elements = [];

    if (config.curve.enabled && config.curve.angle > 0) {
        // 直线+弯道组合
        const curveAngleRad = config.curve.angle * Math.PI / 180;
        const straightRatio = Math.max(0.1, 1 - config.curve.angle / 90);
        const junctionY = roadBottomY - (roadBottomY - roadTopY) * straightRatio;

        // 下半段直线
        drawStraightSection(elements, sections, offsetX, junctionY, roadBottomY, config.guardrail, scale);
        // 上半段弯道
        drawCurvedSection(elements, sections, offsetX, roadTopY, junctionY, curveAngleRad, config.curve.direction, config.guardrail, scale, totalWidth);
    } else {
        // 纯直线
        drawStraightSection(elements, sections, offsetX, roadTopY, roadBottomY, config.guardrail, scale);
    }

    // 底部宽度标注
    drawWidthLabels(elements, sections, offsetX, roadBottomY + 5, totalWidth);

    // 创建道路组
    roadGroup = new fabric.Group(elements, {
        selectable: true,
        hasControls: true,
        hasBorders: true,
        lockUniScaling: false
    });

    roadGroup.isRoad = true;
    roadGroup.roadConfig = { ...config };

    // 添加移动和缩放事件监听器
    roadGroup.on('moving', function() {
        // 当道路移动时，重新计算基准线位置
        if (typeof measureState !== 'undefined' && measureState.baselineX !== null) {
            // 重新设置基准线
            const option = document.getElementById('baselineSelect')?.value || 'auto';
            const result = getBaselineXFromRoad(option);
            if (result) {
                setBaseline(result.x, result.label);
            }
        }
    });

    roadGroup.on('scaling', function() {
        // 当道路缩放时，重新计算基准线位置
        if (typeof measureState !== 'undefined' && measureState.baselineX !== null) {
            // 重新设置基准线
            const option = document.getElementById('baselineSelect')?.value || 'auto';
            const result = getBaselineXFromRoad(option);
            if (result) {
                setBaseline(result.x, result.label);
            }
        }
    });

    canvas.add(roadGroup);
    // 锁定道路到最下层（网格之上）
    canvas.sendToBack(roadGroup);
    // 确保网格在最底层
    if (typeof getGridGroup === 'function') {
        const gridGroup = getGridGroup();
        if (gridGroup) {
            canvas.sendToBack(gridGroup);
        }
    }
    canvas.setActiveObject(roadGroup);
    canvas.renderAll();

    AccidentData.canvasData = canvas.toJSON();
    quickSave();

    return roadGroup;
}

/**
 * 绘制直线路段
 */
function drawStraightSection(elements, sections, offsetX, topY, bottomY, guardrailConfig, scale) {
    sections.forEach(section => {
        const x = offsetX + section.leftX;

        if (section.type === 'guardrail') {
            drawStraightGuardrail(elements, x + section.width / 2, topY, bottomY, guardrailConfig, scale, section.side);
        } else if (section.type === 'shoulder') {
            // 路肩左边界实线
            elements.push(createLine(x, topY, x, bottomY, { strokeWidth: 2 }));
            // 路肩右边界实线
            elements.push(createLine(x + section.width, topY, x + section.width, bottomY, { strokeWidth: 2 }));
        } else if (section.type === 'lane') {
            // 车道左边界实线
            elements.push(createLine(x, topY, x, bottomY, { strokeWidth: 2 }));
            // 车道右边界实线
            elements.push(createLine(x + section.width, topY, x + section.width, bottomY, { strokeWidth: 2 }));
            // 车道中心虚线
            if (section.hasDash) {
                const cx = x + section.width / 2;
                elements.push(createLine(cx, topY, cx, bottomY, {
                    strokeWidth: 1,
                    strokeDashArray: [15, 12]
                }));
            }
        } else if (section.type === 'emergency') {
            // 应急车道左边界实线
            elements.push(createLine(x, topY, x, bottomY, { strokeWidth: 2 }));
            // 应急车道右边界实线
            elements.push(createLine(x + section.width, topY, x + section.width, bottomY, { strokeWidth: 2 }));
        }
    });

    // 去重：相邻section共享的边界线只画一次
    // （上面每个section画自己的左右边界，实际会有重叠，但在视觉上没问题）
}

/**
 * 绘制直线护栏
 */
function drawStraightGuardrail(elements, x, topY, bottomY, guardrailConfig, scale, side) {
    // 护栏主线（粗线）
    elements.push(createLine(x, topY, x, bottomY, { strokeWidth: 3 }));

    // X标记
    const interval = (guardrailConfig.markInterval || 10) * scale;
    const xSize = 8;
    for (let y = topY + interval / 2; y < bottomY; y += interval) {
        // 短横线
        elements.push(createLine(x - 6, y, x + 6, y, { strokeWidth: 2 }));
        // X叉
        elements.push(createLine(x - xSize, y - xSize, x + xSize, y + xSize, { strokeWidth: 2 }));
        elements.push(createLine(x - xSize, y + xSize, x + xSize, y - xSize, { strokeWidth: 2 }));
    }
}

/**
 * 绘制弯道路段
 */
function drawCurvedSection(elements, sections, offsetX, topY, junctionY, curveAngleRad, direction, guardrailConfig, scale, totalWidth) {
    // 弧线中心点
    // 右转弯：圆心在道路左侧
    // 左转弯：圆心在道路右侧
    const baseRadius = Math.max(totalWidth * 2, 300);

    let arcCenterX, arcCenterY;
    if (direction === 'right') {
        arcCenterX = offsetX - baseRadius;
        arcCenterY = junctionY;
    } else {
        arcCenterX = offsetX + totalWidth + baseRadius;
        arcCenterY = junctionY;
    }

    sections.forEach(section => {
        const sectionX = offsetX + section.leftX;

        if (section.type === 'guardrail') {
            const gx = sectionX + section.width / 2;
            drawCurvedGuardrail(elements, gx, arcCenterX, arcCenterY, curveAngleRad, direction, guardrailConfig, scale, junctionY);
        } else if (section.type === 'shoulder') {
            drawCurvedLine(elements, sectionX, arcCenterX, arcCenterY, curveAngleRad, direction, { strokeWidth: 2 });
            drawCurvedLine(elements, sectionX + section.width, arcCenterX, arcCenterY, curveAngleRad, direction, { strokeWidth: 2 });
        } else if (section.type === 'lane') {
            drawCurvedLine(elements, sectionX, arcCenterX, arcCenterY, curveAngleRad, direction, { strokeWidth: 2 });
            drawCurvedLine(elements, sectionX + section.width, arcCenterX, arcCenterY, curveAngleRad, direction, { strokeWidth: 2 });
            if (section.hasDash) {
                const cx = sectionX + section.width / 2;
                drawCurvedLine(elements, cx, arcCenterX, arcCenterY, curveAngleRad, direction, {
                    strokeWidth: 1,
                    strokeDashArray: [15, 12]
                });
            }
        } else if (section.type === 'emergency') {
            drawCurvedLine(elements, sectionX, arcCenterX, arcCenterY, curveAngleRad, direction, { strokeWidth: 2 });
            drawCurvedLine(elements, sectionX + section.width, arcCenterX, arcCenterY, curveAngleRad, direction, { strokeWidth: 2 });
        }
    });
}

/**
 * 绘制单条弧线
 */
function drawCurvedLine(elements, lineX, arcCenterX, arcCenterY, curveAngleRad, direction, options) {
    const radius = Math.abs(lineX - arcCenterX);
    if (radius <= 0) return;

    let startX, startY, endX, endY;
    let sweepFlag;

    if (direction === 'right') {
        // 右转弯：从下方(junctionY)弧向右上方
        startX = lineX;
        startY = arcCenterY; // junctionY
        endX = arcCenterX + radius * Math.cos(curveAngleRad);
        endY = arcCenterY - radius * Math.sin(curveAngleRad);
        sweepFlag = 0; // 逆时针
    } else {
        // 左转弯：从下方弧向左上方
        startX = lineX;
        startY = arcCenterY;
        endX = arcCenterX - radius * Math.cos(curveAngleRad);
        endY = arcCenterY - radius * Math.sin(curveAngleRad);
        sweepFlag = 1; // 顺时针
    }

    const largeArc = curveAngleRad > Math.PI ? 1 : 0;

    const pathStr = `M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} ${sweepFlag} ${endX} ${endY}`;

    const pathOptions = {
        fill: '',
        stroke: ROAD_CONFIG.color,
        strokeWidth: options.strokeWidth || 2,
        selectable: false,
        evented: false
    };

    if (options.strokeDashArray) {
        pathOptions.strokeDashArray = options.strokeDashArray;
    }

    elements.push(new fabric.Path(pathStr, pathOptions));
}

/**
 * 绘制弯道护栏
 */
function drawCurvedGuardrail(elements, lineX, arcCenterX, arcCenterY, curveAngleRad, direction, guardrailConfig, scale, junctionY) {
    const radius = Math.abs(lineX - arcCenterX);
    if (radius <= 0) return;

    // 护栏主弧线
    drawCurvedLine(elements, lineX, arcCenterX, arcCenterY, curveAngleRad, direction, { strokeWidth: 3 });

    // X标记沿弧线
    const interval = (guardrailConfig.markInterval || 10) * scale;
    const arcLength = radius * curveAngleRad;
    const numMarks = Math.floor(arcLength / interval);
    const xSize = 8;

    for (let i = 1; i <= numMarks; i++) {
        const t = (i * interval) / arcLength;
        if (t > 1) break;

        const angle = t * curveAngleRad;
        let px, py, perpX, perpY;

        if (direction === 'right') {
            px = arcCenterX + radius * Math.cos(angle);
            py = arcCenterY - radius * Math.sin(angle);
            // 垂直于弧线的方向
            perpX = Math.cos(angle);
            perpY = -Math.sin(angle);
        } else {
            px = arcCenterX - radius * Math.cos(angle);
            py = arcCenterY - radius * Math.sin(angle);
            perpX = -Math.cos(angle);
            perpY = -Math.sin(angle);
        }

        // 切线方向（垂直于半径）
        const tanX = -perpY;
        const tanY = perpX;

        // 短横线
        elements.push(createLine(px - perpX * 6, py - perpY * 6, px + perpX * 6, py + perpY * 6, { strokeWidth: 2 }));

        // X叉
        const dx1 = tanX * xSize + perpX * xSize;
        const dy1 = tanY * xSize + perpY * xSize;
        const dx2 = tanX * xSize - perpX * xSize;
        const dy2 = tanY * xSize - perpY * xSize;

        elements.push(createLine(px - dx1, py - dy1, px + dx1, py + dy1, { strokeWidth: 2 }));
        elements.push(createLine(px - dx2, py - dy2, px + dx2, py + dy2, { strokeWidth: 2 }));
    }
}

/**
 * 绘制底部宽度标注
 */
function drawWidthLabels(elements, sections, offsetX, labelY, totalWidth) {
    const labelSections = sections.filter(s => s.type !== 'guardrail');

    labelSections.forEach(section => {
        const x = offsetX + section.leftX;
        const w = section.width;
        const centerX = x + w / 2;

        if (section.widthLabel) {
            // 宽度数值（居中，上移，更小）
            elements.push(new fabric.Text(section.widthLabel, {
                left: centerX,
                top: labelY + 2,
                fontSize: 7,
                fontFamily: 'SimHei',
                fill: ROAD_CONFIG.color,
                textAlign: 'center',
                originX: 'center',
                selectable: false,
                evented: false
            }));

            // 名称标注（居中，上移，更小）
            elements.push(new fabric.Text(section.label, {
                left: centerX,
                top: labelY + 12,
                fontSize: 7,
                fontFamily: 'SimHei',
                fill: ROAD_CONFIG.color,
                textAlign: 'center',
                originX: 'center',
                selectable: false,
                evented: false
            }));

            // 左右箭头线（上移）
            elements.push(createLine(x + 2, labelY + 8, x + w - 2, labelY + 8, { strokeWidth: 1 }));
            // 左箭头
            elements.push(createLine(x + 2, labelY + 8, x + 5, labelY + 5, { strokeWidth: 1 }));
            elements.push(createLine(x + 2, labelY + 8, x + 5, labelY + 11, { strokeWidth: 1 }));
            // 右箭头
            elements.push(createLine(x + w - 2, labelY + 8, x + w - 5, labelY + 5, { strokeWidth: 1 }));
            elements.push(createLine(x + w - 2, labelY + 8, x + w - 5, labelY + 11, { strokeWidth: 1 }));
        }
    });
}

/**
 * 创建线条（工具函数）
 */
function createLine(x1, y1, x2, y2, options) {
    const lineOptions = {
        stroke: ROAD_CONFIG.color,
        strokeWidth: options.strokeWidth || ROAD_CONFIG.lineWidth,
        selectable: false,
        evented: false
    };
    if (options.strokeDashArray) {
        lineOptions.strokeDashArray = options.strokeDashArray;
    }
    return new fabric.Line([x1, y1, x2, y2], lineOptions);
}

/**
 * 从表单获取道路配置
 */
function getRoadConfigFromForm() {
    return {
        lanes: parseInt(document.querySelector('.lane-btn.active').dataset.lanes) || 3,
        laneWidth: parseFloat(document.getElementById('laneWidth').value) || 3.75,
        emergencyLane: {
            enabled: document.getElementById('emergencyEnabled').checked,
            sides: document.getElementById('emergencySides').value,
            width: parseFloat(document.getElementById('emergencyWidth').value) || 2.5
        },
        shoulder: {
            enabled: document.getElementById('shoulderEnabled').checked,
            sides: document.getElementById('shoulderSides').value,
            width: parseFloat(document.getElementById('shoulderWidth').value) || 1.5
        },
        guardrail: {
            enabled: document.getElementById('guardrailEnabled').checked,
            sides: document.getElementById('guardrailSides').value,
            markInterval: parseFloat(document.getElementById('guardrailInterval').value) || 10
        },
        curve: {
            enabled: document.getElementById('curveEnabled').checked,
            direction: document.getElementById('curveDirection').value,
            angle: parseFloat(document.getElementById('curveAngle').value) || 15
        }
    };
}

/**
 * 保存道路配置
 */
function saveRoadConfig(config) {
    AccidentData.roadConfig = config;
    quickSave();
}

/**
 * 删除道路
 */
function removeRoad() {
    if (roadGroup) {
        getCanvas().remove(roadGroup);
        roadGroup = null;
        getCanvas().renderAll();
    }
}

/**
 * 获取道路组
 */
function getRoadGroup() {
    return roadGroup;
}

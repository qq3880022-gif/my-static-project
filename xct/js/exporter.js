/**
 * 导出模块
 * 生成与纸质《道路交通事故现场图》完全一致的高清图片
 */

// 导出画布引用
let exportCanvas = null;
let exportCtx = null;

// 纸张布局常量 (A4 300dpi: 2480 x 3508)
const LAYOUT = {
    width: 2480,
    height: 3508,
    margin: 80,         // 页面边距
    borderWidth: 3,     // 外边框线宽
    thinLine: 1.5,      // 细线
    titleFontSize: 56,  // 标题字号
    labelFontSize: 30,  // 标签字号
    valueFontSize: 28,  // 值字号
    descFontSize: 32,   // 说明字号
    fontFamily: 'SimHei, "Microsoft YaHei", sans-serif'
};

/**
 * 导出完整现场图
 * @param {string} format - 导出格式 'png' 或 'jpg'
 */
async function exportImage(format = 'png') {
    try {
        console.log('开始导出图片...');

        // 创建导出画布
        exportCanvas = document.createElement('canvas');
        exportCtx = exportCanvas.getContext('2d');

        exportCanvas.width = LAYOUT.width;
        exportCanvas.height = LAYOUT.height;

        // 填充白色背景
        exportCtx.fillStyle = '#fff';
        exportCtx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);

        const M = LAYOUT.margin;
        const W = LAYOUT.width - 2 * M;  // 内容区宽度
        let y = M;

        // ==================== 1. 标题 ====================
        y = drawTitle(y);

        // ==================== 2. 基础信息表格 ====================
        y = drawInfoTable(y);

        // 计算底部区域所需高度（说明 + 绘图时间 + 签名）
        const descHeight = 300;   // 说明区域
        const drawTimeHeight = 60; // 绘图时间行
        const sigHeight = 220;     // 签名区域 (标签 + 签名框)
        const bottomTotal = descHeight + drawTimeHeight + sigHeight;

        // ==================== 3. 画布绘图区（大方框网格） ====================
        const drawingAreaHeight = LAYOUT.height - M - y - bottomTotal - 20;
        await drawDrawingArea(y, drawingAreaHeight);
        y += drawingAreaHeight;

        // ==================== 4. 说明区域 ====================
        y = drawDescriptionArea(y);

        // ==================== 5. 绘图时间 ====================
        y = drawDrawTimeRow(y);

        // ==================== 6. 签名区域 ====================
        y = await drawSignatureArea(y);

        // ==================== 7. 最外层大边框 ====================
        exportCtx.strokeStyle = '#000';
        exportCtx.lineWidth = LAYOUT.borderWidth;
        exportCtx.strokeRect(M, M, W, y - M);

        // 导出图片
        const dataUrl = exportCanvas.toDataURL(`image/${format}`, EXPORT_CONFIG.quality);
        downloadImage(dataUrl, `事故现场图_${formatDate(new Date())}.${format}`);

        console.log('导出完成');
    } catch (error) {
        console.error('导出失败:', error);
        alert('导出失败: ' + error.message);
    }
}

/**
 * 绘制标题
 */
function drawTitle(startY) {
    const M = LAYOUT.margin;
    const W = LAYOUT.width - 2 * M;

    exportCtx.save();
    exportCtx.font = `bold ${LAYOUT.titleFontSize}px ${LAYOUT.fontFamily}`;
    exportCtx.fillStyle = '#000';
    exportCtx.textAlign = 'center';
    exportCtx.textBaseline = 'middle';

    const titleHeight = 90;
    exportCtx.fillText('道路交通事故现场图', LAYOUT.width / 2, startY + titleHeight / 2);

    // 标题下横线
    exportCtx.strokeStyle = '#000';
    exportCtx.lineWidth = LAYOUT.borderWidth;
    exportCtx.beginPath();
    exportCtx.moveTo(M, startY + titleHeight);
    exportCtx.lineTo(M + W, startY + titleHeight);
    exportCtx.stroke();

    exportCtx.restore();
    return startY + titleHeight;
}

/**
 * 绘制基础信息表格区域
 * 参考现场图正面.jpg: 两行表格
 * 第1行: 到达现场时间 ____年____月____日____时____分 | 天气 ____
 * 第2行: 事故地点 _____________________________ | 路面性质 ____
 */
function drawInfoTable(startY) {
    const M = LAYOUT.margin;
    const W = LAYOUT.width - 2 * M;
    const rowHeight = 60;
    const labelFont = `${LAYOUT.labelFontSize}px ${LAYOUT.fontFamily}`;
    const valueFont = `${LAYOUT.valueFontSize}px ${LAYOUT.fontFamily}`;

    exportCtx.save();
    exportCtx.strokeStyle = '#000';
    exportCtx.fillStyle = '#000';
    exportCtx.textBaseline = 'middle';

    let y = startY;

    // === 第1行: 到达现场时间 ... | 天气 ... ===
    const row1Y = y;
    // 横线(行底)
    exportCtx.lineWidth = LAYOUT.thinLine;
    exportCtx.beginPath();
    exportCtx.moveTo(M, row1Y + rowHeight);
    exportCtx.lineTo(M + W, row1Y + rowHeight);
    exportCtx.stroke();

    // 到达时间
    exportCtx.font = labelFont;
    exportCtx.textAlign = 'left';
    const timeLabel = '到达现场时间';
    exportCtx.fillText(timeLabel, M + 20, row1Y + rowHeight / 2);

    // 解析时间值
    const arriveTime = AccidentData.basicInfo.arriveTime;
    let yearStr = '    ', monthStr = '  ', dayStr = '  ', hourStr = '  ', minStr = '  ';
    if (arriveTime) {
        try {
            const d = new Date(arriveTime);
            if (!isNaN(d.getTime())) {
                yearStr = String(d.getFullYear());
                monthStr = String(d.getMonth() + 1);
                dayStr = String(d.getDate());
                hourStr = String(d.getHours());
                minStr = String(d.getMinutes());
            }
        } catch (e) { }
    }

    exportCtx.font = valueFont;
    let tx = M + 250;
    const parts = [
        { val: yearStr, unit: '年' },
        { val: monthStr, unit: '月' },
        { val: dayStr, unit: '日' },
        { val: hourStr, unit: '时' },
        { val: minStr, unit: '分' }
    ];

    parts.forEach(p => {
            // 绘制值（居中）
            const valWidth = 60;
            exportCtx.textAlign = 'center';
            exportCtx.fillText(p.val, tx + valWidth / 2, row1Y + rowHeight / 2);
            tx += valWidth;
            // 绘制单位
            exportCtx.textAlign = 'left';
            exportCtx.font = labelFont;
            exportCtx.fillText(p.unit, tx, row1Y + rowHeight / 2);
            tx += exportCtx.measureText(p.unit).width + 10;
            exportCtx.font = valueFont;
        });

    // 竖线分隔（天气前面）
    const weatherSepX = M + W * 0.7;
    exportCtx.lineWidth = LAYOUT.thinLine;
    exportCtx.beginPath();
    exportCtx.moveTo(weatherSepX, row1Y);
    exportCtx.lineTo(weatherSepX, row1Y + rowHeight);
    exportCtx.stroke();

    // 天气
    exportCtx.font = labelFont;
    exportCtx.textAlign = 'left';
    exportCtx.fillText('天气', weatherSepX + 20, row1Y + rowHeight / 2);
    exportCtx.font = valueFont;
    const weatherVal = AccidentData.basicInfo.weather || '';
    exportCtx.fillText(weatherVal, weatherSepX + 110, row1Y + rowHeight / 2);

    y = row1Y + rowHeight;

    // === 第2行: 事故地点 ... | 路面性质 ... ===
    const row2Y = y;
    exportCtx.lineWidth = LAYOUT.thinLine;
    exportCtx.beginPath();
    exportCtx.moveTo(M, row2Y + rowHeight);
    exportCtx.lineTo(M + W, row2Y + rowHeight);
    exportCtx.stroke();

    // 事故地点
    exportCtx.font = labelFont;
    exportCtx.textAlign = 'left';
    exportCtx.fillText('事故地点', M + 20, row2Y + rowHeight / 2);
    exportCtx.font = valueFont;
    const location = AccidentData.basicInfo.location || '';
    exportCtx.fillText(location, M + 170, row2Y + rowHeight / 2);

    // 竖线分隔
    exportCtx.beginPath();
    exportCtx.moveTo(weatherSepX, row2Y);
    exportCtx.lineTo(weatherSepX, row2Y + rowHeight);
    exportCtx.stroke();

    // 路面性质
    exportCtx.font = labelFont;
    exportCtx.textAlign = 'left';
    exportCtx.fillText('路面性质', weatherSepX + 20, row2Y + rowHeight / 2);
    exportCtx.font = valueFont;
    const roadSurface = AccidentData.basicInfo.roadSurface || '';
    exportCtx.fillText(roadSurface, weatherSepX + 170, row2Y + rowHeight / 2);

    y = row2Y + rowHeight;

    exportCtx.restore();
    return y;
}

/**
 * 绘制绘图区域（大方框+网格）
 */
async function drawDrawingArea(startY, height) {
    const M = LAYOUT.margin;
    const W = LAYOUT.width - 2 * M;

    exportCtx.save();

    // 绘制网格背景 - 铺满整个绘图区
    const gridSize = 40;
    exportCtx.strokeStyle = '#ddd';
    exportCtx.lineWidth = 0.5;

    for (let gx = M; gx <= M + W; gx += gridSize) {
        exportCtx.beginPath();
        exportCtx.moveTo(gx, startY);
        exportCtx.lineTo(gx, startY + height);
        exportCtx.stroke();
    }
    for (let gy = startY; gy <= startY + height; gy += gridSize) {
        exportCtx.beginPath();
        exportCtx.moveTo(M, gy);
        exportCtx.lineTo(M + W, gy);
        exportCtx.stroke();
    }

    // 绘制画布内容（道路、图标等）- 铺满绘图区
    const canvas = getCanvas();
    if (canvas) {
        try {
            const origBg = canvas.backgroundColor;
            canvas.backgroundColor = 'transparent';

            const canvasDataUrl = canvas.toDataURL({
                format: 'png',
                multiplier: 2
            });

            canvas.backgroundColor = origBg;

            await new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    const imgScaleX = W / img.width;
                    const imgScaleY = height / img.height;
                    const imgScale = Math.min(imgScaleX, imgScaleY);

                    const imgW = img.width * imgScale;
                    const imgH = img.height * imgScale;
                    const imgX = M + (W - imgW) / 2;
                    const imgY = startY + (height - imgH) / 2;

                    exportCtx.drawImage(img, imgX, imgY, imgW, imgH);
                    resolve();
                };
                img.onerror = () => resolve();
                img.src = canvasDataUrl;
            });
        } catch (e) {
            console.warn('画布导出失败，使用备用方案');
            try {
                const objects = canvas.getObjects();
                const scaleX = W / canvas.width;
                const scaleY = height / canvas.height;
                const drawScale = Math.min(scaleX, scaleY);
                const offsetX = M + (W - canvas.width * drawScale) / 2;
                const offsetY = startY + (height - canvas.height * drawScale) / 2;

                exportCtx.save();
                exportCtx.translate(offsetX, offsetY);
                exportCtx.scale(drawScale, drawScale);

                objects.forEach(obj => {
                    if (obj.excludeFromExport) return;
                    if (obj.type === 'line') {
                        exportCtx.beginPath();
                        exportCtx.strokeStyle = obj.stroke || '#000';
                        exportCtx.lineWidth = obj.strokeWidth || 1;
                        if (obj.strokeDashArray) exportCtx.setLineDash(obj.strokeDashArray);
                        exportCtx.moveTo(obj.x1, obj.y1);
                        exportCtx.lineTo(obj.x2, obj.y2);
                        exportCtx.stroke();
                        exportCtx.setLineDash([]);
                    } else if (obj.type === 'text' || obj.type === 'i-text') {
                        exportCtx.font = `${obj.fontSize || 14}px ${obj.fontFamily || 'SimHei'}`;
                        exportCtx.fillStyle = obj.fill || '#000';
                        exportCtx.textAlign = 'left';
                        exportCtx.textBaseline = 'top';
                        exportCtx.fillText(obj.text, obj.left, obj.top);
                    } else if (obj.type === 'group') {
                        exportCtx.save();
                        exportCtx.translate(obj.left + obj.width / 2, obj.top + obj.height / 2);
                        if (obj.angle) exportCtx.rotate(obj.angle * Math.PI / 180);
                        exportCtx.scale(obj.scaleX || 1, obj.scaleY || 1);
                        const groupObjs = obj.getObjects ? obj.getObjects() : [];
                        groupObjs.forEach(child => {
                            if (child.type === 'line') {
                                exportCtx.beginPath();
                                exportCtx.strokeStyle = child.stroke || '#000';
                                exportCtx.lineWidth = child.strokeWidth || 1;
                                if (child.strokeDashArray) exportCtx.setLineDash(child.strokeDashArray);
                                exportCtx.moveTo(child.x1, child.y1);
                                exportCtx.lineTo(child.x2, child.y2);
                                exportCtx.stroke();
                                exportCtx.setLineDash([]);
                            } else if (child.type === 'text') {
                                exportCtx.font = `${child.fontSize || 10}px ${child.fontFamily || 'SimHei'}`;
                                exportCtx.fillStyle = child.fill || '#000';
                                exportCtx.textAlign = 'left';
                                exportCtx.textBaseline = 'top';
                                exportCtx.fillText(child.text, child.left, child.top);
                            }
                        });
                        exportCtx.restore();
                    }
                });

                exportCtx.restore();
            } catch (e2) {
                console.warn('备用方案也失败:', e2);
            }
        }
    }

    // 绘制方向箭头（右上角，位置下移）
    drawDirectionArrow(M + W - 180, startY + 120);

    // 绘图区域边框
    exportCtx.strokeStyle = '#000';
    exportCtx.lineWidth = LAYOUT.borderWidth;
    exportCtx.beginPath();
    exportCtx.moveTo(M, startY);
    exportCtx.lineTo(M + W, startY);
    exportCtx.stroke();
    exportCtx.beginPath();
    exportCtx.moveTo(M, startY + height);
    exportCtx.lineTo(M + W, startY + height);
    exportCtx.stroke();

    exportCtx.restore();
}

/**
 * 绘制方向指示箭头
 */
function drawDirectionArrow(x, y) {
    const direction = AccidentData.basicInfo.direction || '北';
    const hLineWidth = 50;  // 水平线宽度（单边）
    const vLineHeight = 35; // 垂直线高度
    const arrowLen = 15;    // 箭头长度
    const arrowHead = 10;   // 箭头宽度

    exportCtx.save();
    
    // 绘制"方向"文字（在左边）
    exportCtx.font = `bold 28px ${LAYOUT.fontFamily}`;
    exportCtx.fillStyle = '#000';
    exportCtx.textAlign = 'left';
    exportCtx.textBaseline = 'middle';
    exportCtx.fillText('方向', x - hLineWidth - 100, y);
    
    // 绘制水平直线（T字的横线）
    exportCtx.strokeStyle = '#000';
    exportCtx.lineWidth = 2;
    exportCtx.beginPath();
    exportCtx.moveTo(x - hLineWidth, y);
    exportCtx.lineTo(x + hLineWidth, y);
    exportCtx.stroke();

    // 绘制垂直线（十字的竖线，向上和向下延伸）
    exportCtx.beginPath();
    exportCtx.moveTo(x, y - vLineHeight);
    exportCtx.lineTo(x, y + vLineHeight);
    exportCtx.stroke();

    // 绘制箭头（在竖线顶端）
    const arrowY = y - vLineHeight;
    
    // 箭头头部（填充三角形）
    exportCtx.fillStyle = '#000';
    exportCtx.beginPath();
    exportCtx.moveTo(x, arrowY - arrowLen);
    exportCtx.lineTo(x - arrowHead, arrowY);
    exportCtx.lineTo(x + arrowHead, arrowY);
    exportCtx.closePath();
    exportCtx.fill();

    // 方向文字（在箭头上方）
    exportCtx.font = `bold 28px ${LAYOUT.fontFamily}`;
    exportCtx.fillStyle = '#000';
    exportCtx.textAlign = 'center';
    exportCtx.textBaseline = 'middle';
    exportCtx.fillText(direction, x, arrowY - arrowLen - 15);

    exportCtx.restore();
}

/**
 * 绘制说明区域
 */
function drawDescriptionArea(startY) {
    const M = LAYOUT.margin;
    const W = LAYOUT.width - 2 * M;
    const minHeight = 300;
    const padding = 20;
    const lineHeight = 48;

    exportCtx.save();

    let y = startY + padding;

    // "说明" 标签（左侧）
    exportCtx.font = `bold ${LAYOUT.labelFontSize}px ${LAYOUT.fontFamily}`;
    exportCtx.fillStyle = '#000';
    exportCtx.textAlign = 'left';
    exportCtx.textBaseline = 'top';
    const labelText = '说明';
    const labelWidth = exportCtx.measureText(labelText).width;
    exportCtx.fillText(labelText, M + padding, y);

    // 说明内容（紧跟标签右侧）
    exportCtx.font = `${LAYOUT.descFontSize}px ${LAYOUT.fontFamily}`;
    const description = AccidentData.description || '';
    const contentStartX = M + padding + labelWidth + 20;
    const maxTextWidth = M + W - padding - contentStartX;

    // 先画内容文字
    let textY = y;
    if (description) {
        const lines = wrapText(exportCtx, description, maxTextWidth, LAYOUT.descFontSize);
        lines.forEach((line, idx) => {
            const lineX = (idx === 0) ? contentStartX : M + padding * 2;
            exportCtx.fillText(line, lineX, textY);
            textY += lineHeight;
        });
    }

    // 确保至少有几行下划线
    const totalLines = Math.max(description ? Math.ceil(textY - y) / lineHeight : 0, 5);
    const bottomY = Math.max(y + totalLines * lineHeight + padding, startY + minHeight);

    // 画下划线（每行一条）
    exportCtx.strokeStyle = '#000';
    exportCtx.lineWidth = LAYOUT.thinLine;
    for (let i = 0; i < totalLines; i++) {
        const lineY = y + (i + 1) * lineHeight - 5;
        if (lineY > bottomY - padding) break;
        const lineStartX = (i === 0) ? contentStartX : M + padding * 2;
        exportCtx.beginPath();
        exportCtx.moveTo(lineStartX, lineY);
        exportCtx.lineTo(M + W - padding, lineY);
        exportCtx.stroke();
    }

    // 底部横线
    exportCtx.strokeStyle = '#000';
    exportCtx.lineWidth = LAYOUT.thinLine;
    exportCtx.beginPath();
    exportCtx.moveTo(M, bottomY);
    exportCtx.lineTo(M + W, bottomY);
    exportCtx.stroke();

    exportCtx.restore();
    return bottomY;
}

/**
 * 绘制绘图时间行（右对齐）
 */
function drawDrawTimeRow(startY) {
    const M = LAYOUT.margin;
    const W = LAYOUT.width - 2 * M;
    const rowHeight = 60;

    exportCtx.save();
    exportCtx.fillStyle = '#000';
    exportCtx.strokeStyle = '#000';
    exportCtx.textBaseline = 'middle';
    exportCtx.lineWidth = LAYOUT.thinLine;

    const labelFont = `${LAYOUT.labelFontSize}px ${LAYOUT.fontFamily}`;
    const valueFont = `${LAYOUT.valueFontSize}px ${LAYOUT.fontFamily}`;

    // 先计算总宽度以便右对齐
    const parts = [
        { val: '', unit: '年' },
        { val: '', unit: '月' },
        { val: '', unit: '日' },
        { val: '', unit: '时' },
        { val: '', unit: '分' }
    ];

    // 解析绘图时间
    const drawTime = AccidentData.drawTime;
    let yearStr = '    ', monthStr = '  ', dayStr = '  ', hourStr = '  ', minStr = '  ';
    if (drawTime) {
        try {
            const d = new Date(drawTime);
            if (!isNaN(d.getTime())) {
                yearStr = String(d.getFullYear());
                monthStr = String(d.getMonth() + 1);
                dayStr = String(d.getDate());
                hourStr = String(d.getHours());
                minStr = String(d.getMinutes());
            }
        } catch (e) { }
    }

    const partsData = [
        { val: yearStr, unit: '年' },
        { val: monthStr, unit: '月' },
        { val: dayStr, unit: '日' },
        { val: hourStr, unit: '时' },
        { val: minStr, unit: '分' }
    ];

    // 从右侧开始计算起点
    exportCtx.font = labelFont;
    let totalWidth = exportCtx.measureText('绘图时间').width + 20;
    partsData.forEach(p => {
        totalWidth += 60; // valWidth
        exportCtx.font = labelFont;
        totalWidth += exportCtx.measureText(p.unit).width + 10;
    });

    let tx = M + W - totalWidth - 20;

    exportCtx.font = labelFont;
    exportCtx.textAlign = 'left';
    exportCtx.fillText('绘图时间', tx, startY + rowHeight / 2);
    tx += exportCtx.measureText('绘图时间').width + 20;

    exportCtx.font = valueFont;
    partsData.forEach(p => {
        const valWidth = 60;
        exportCtx.textAlign = 'center';
        exportCtx.fillText(p.val, tx + valWidth / 2, startY + rowHeight / 2);
        tx += valWidth;
        exportCtx.textAlign = 'left';
        exportCtx.font = labelFont;
        exportCtx.fillText(p.unit, tx, startY + rowHeight / 2);
        tx += exportCtx.measureText(p.unit).width + 10;
        exportCtx.font = valueFont;
    });

    // 底部横线
    exportCtx.strokeStyle = '#000';
    exportCtx.lineWidth = LAYOUT.thinLine;
    exportCtx.beginPath();
    exportCtx.moveTo(M, startY + rowHeight);
    exportCtx.lineTo(M + W, startY + rowHeight);
    exportCtx.stroke();

    exportCtx.restore();
    return startY + rowHeight;
}

/**
 * 绘制签名区域
 * 无边框样式：标签 + 下划线签名区
 */
async function drawSignatureArea(startY) {
    const M = LAYOUT.margin;
    const W = LAYOUT.width - 2 * M;
    const totalHeight = 180;
    const colWidth = W / 3;
    const padding = 20;

    exportCtx.save();

    const signatures = [
        { label: '勘察员签名', key: 'investigator' },
        { label: '绘图人签名', key: 'drawer' },
        { label: '当事人（或见证人）签名', key: 'witness' }
    ];

    for (let i = 0; i < signatures.length; i++) {
        const x = M + i * colWidth;

        // 签名标签（顶部居中）
        exportCtx.font = `${LAYOUT.labelFontSize}px ${LAYOUT.fontFamily}`;
        exportCtx.fillStyle = '#000';
        exportCtx.textAlign = 'center';
        exportCtx.textBaseline = 'top';
        exportCtx.fillText(signatures[i].label, x + colWidth / 2, startY + padding);

        // 签名图片（如果有）
        const sigData = AccidentData.signatures[signatures[i].key];
        if (sigData) {
            await drawSignatureImage(
                exportCtx, sigData,
                x + 20, startY + padding + 40,
                colWidth - 40, totalHeight - padding * 2 - 60
            );
        }


    }

    exportCtx.restore();
    return startY + totalHeight;
}

/**
 * 绘制签名图片
 */
function drawSignatureImage(ctx, dataUrl, x, y, width, height) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(width * 0.9 / img.width, height * 0.9 / img.height);
            const imgWidth = img.width * scale;
            const imgHeight = img.height * scale;
            const imgX = x + (width - imgWidth) / 2;
            const imgY = y + (height - imgHeight) / 2;

            ctx.drawImage(img, imgX, imgY, imgWidth, imgHeight);
            resolve();
        };
        img.onerror = () => resolve();
        img.src = dataUrl;
    });
}

/**
 * 文字自动换行
 */
function wrapText(ctx, text, maxWidth, fontSize) {
    const lines = [];
    let currentLine = '';

    for (let i = 0; i < text.length; i++) {
        const testLine = currentLine + text[i];
        const metrics = ctx.measureText(testLine);

        if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = text[i];
        } else {
            currentLine = testLine;
        }
    }

    if (currentLine) {
        lines.push(currentLine);
    }

    return lines;
}

/**
 * 下载图片
 */
function downloadImage(dataUrl, filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * 格式化日期时间
 */
function formatDateTime(dateStr) {
    if (!dateStr) return '未填写';

    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;

        return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}时${date.getMinutes()}分`;
    } catch {
        return dateStr;
    }
}

/**
 * 格式化日期
 */
function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${y}${m}${d}_${h}${min}`;
}

/**
 * 生成事故说明初稿
 */
function generateDescription() {
    const canvas = getCanvas();
    if (!canvas) return '';

    const arriveTime = formatDateTime(AccidentData.basicInfo.arriveTime);
    const location = AccidentData.basicInfo.location;
    const weather = AccidentData.basicInfo.weather;
    const roadSurface = AccidentData.basicInfo.roadSurface;

    const symbols = getCanvasSymbols();
    const vehicles = symbols.filter(s => s.category === 'vehicles');
    const people = symbols.filter(s => s.category === 'people');
    const traces = symbols.filter(s => s.category === 'traces');

    let desc = `${arriveTime}，`;
    desc += `在${location}发生交通事故。`;
    desc += `天气：${weather}，路面性质：${roadSurface}。`;

    if (vehicles.length > 0) {
        const vehicleNames = [...new Set(vehicles.map(v => v.name))];
        desc += `现场有${vehicleNames.join('、')}等车辆。`;
    }

    if (people.length > 0) {
        const peopleNames = [...new Set(people.map(p => p.name))];
        desc += `有人员${peopleNames.join('、')}。`;
    }

    if (traces.length > 0) {
        const traceNames = [...new Set(traces.map(t => t.name))];
        desc += `现场留有${traceNames.join('、')}等痕迹。`;
    }

    // 追加测距标注数据
    if (typeof getMeasurementSummary === 'function') {
        const mdata = getMeasurementSummary();
        if (mdata.length > 0) {
            desc += '定位数据：';
            mdata.forEach(m => {
                desc += `${m.from}距${m.to}为${m.distance}；`;
            });
        }
    }

    return desc;
}

/**
 * 导出为JSON数据（用于备份）
 */
function exportAsJSON() {
    const canvas = getCanvas();
    const data = {
        basicInfo: AccidentData.basicInfo,
        roadConfig: AccidentData.roadConfig,
        canvasData: canvas ? canvas.toJSON() : null,
        description: AccidentData.description,
        drawTime: AccidentData.drawTime,
        signatures: AccidentData.signatures,
        exportTime: new Date().toISOString()
    };

    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    downloadImage(url, `事故数据_${formatDate(new Date())}.json`);
    URL.revokeObjectURL(url);
}

/**
 * 从JSON导入数据
 */
function importFromJSON(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);

                Object.assign(AccidentData.basicInfo, data.basicInfo || {});
                Object.assign(AccidentData.roadConfig, data.roadConfig || {});
                AccidentData.description = data.description || '';
                AccidentData.drawTime = data.drawTime || null;
                Object.assign(AccidentData.signatures, data.signatures || {});

                if (data.canvasData) {
                    const canvas = getCanvas();
                    canvas.loadFromJSON(data.canvasData, () => {
                        canvas.renderAll();
                        resolve();
                    });
                } else {
                    resolve();
                }
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = reject;
        reader.readAsText(file);
    });
}

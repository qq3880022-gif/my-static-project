/**
 * 签名模块
 * 手写签名功能
 */

// 签名画布
let signatureCanvas = null;

// 当前签名的类型
let currentSignatureType = null;

/**
 * 打开签名弹窗
 * @param {string} type - 签名类型：investigator/drawer/witness
 */
function openSignature(type) {
    currentSignatureType = type;

    // 显示弹窗
    const modal = document.getElementById('signatureModal');
    modal.style.display = 'flex';

    // 防止背景滚动（手机端）
    document.body.style.overflow = 'hidden';

    // 延迟初始化，确保弹窗已渲染完毕获取到正确尺寸
    setTimeout(() => {
        // 初始化签名画布
        initSignatureCanvas();

        // 如果已有签名，显示在画布上
        const existingSignature = AccidentData.signatures[type];
        if (existingSignature) {
            loadSignatureToCanvas(existingSignature);
        }
    }, 50);
}

/**
 * 关闭签名弹窗
 */
function closeSignature() {
    const modal = document.getElementById('signatureModal');
    modal.style.display = 'none';

    // 恢复背景滚动
    document.body.style.overflow = '';

    // 清理画布
    if (signatureCanvas) {
        signatureCanvas.dispose();
        signatureCanvas = null;
    }

    currentSignatureType = null;
}

/**
 * 初始化签名画布
 */
function initSignatureCanvas() {
    const canvasEl = document.getElementById('signatureCanvas');
    const modalContent = canvasEl.closest('.modal-content');

    // 获取画布容器的实际可用尺寸
    const containerWidth = modalContent.clientWidth - 2; // 减去边框
    const canvasHeight = Math.max(250, Math.min(window.innerHeight * 0.45, 400));

    // 设置画布尺寸
    canvasEl.width = containerWidth;
    canvasEl.height = canvasHeight;

    signatureCanvas = new fabric.Canvas('signatureCanvas', {
        isDrawingMode: true,
        width: containerWidth,
        height: canvasHeight,
        backgroundColor: '#fff'
    });

    // 设置画笔属性
    signatureCanvas.freeDrawingBrush.color = '#000';
    signatureCanvas.freeDrawingBrush.width = 3;

    // 监听笔迹粗细调整
    const brushSizeInput = document.getElementById('brushSize');
    brushSizeInput.value = 3;
    brushSizeInput.oninput = function() {
        signatureCanvas.freeDrawingBrush.width = parseInt(this.value);
    };

    // 处理触摸设备上的画布滚动冲突
    const upperCanvas = signatureCanvas.upperCanvasEl;
    if (upperCanvas) {
        upperCanvas.style.touchAction = 'none';
    }
}

/**
 * 清除签名
 */
function clearSignature() {
    if (signatureCanvas) {
        signatureCanvas.clear();
        signatureCanvas.backgroundColor = '#fff';
        signatureCanvas.renderAll();
    }
}

/**
 * 确认签名
 */
function confirmSignature() {
    if (!signatureCanvas || !currentSignatureType) return;

    // 检查是否有签名内容
    const objects = signatureCanvas.getObjects();
    if (objects.length === 0) {
        alert('请先签名');
        return;
    }

    // 导出签名为DataURL
    const signatureData = signatureCanvas.toDataURL({
        format: 'png',
        quality: 1
    });

    // 保存签名数据
    AccidentData.signatures[currentSignatureType] = signatureData;
    quickSave();

    // 更新签名显示
    updateSignatureDisplay(currentSignatureType, signatureData);

    // 关闭弹窗
    closeSignature();
}

/**
 * 更新签名显示
 * @param {string} type - 签名类型
 * @param {string} dataUrl - 签名图片DataURL
 */
function updateSignatureDisplay(type, dataUrl) {
    const signBox = document.getElementById(`${type}Sign`);
    if (!signBox) return;

    // 清除占位符
    signBox.innerHTML = '';

    // 创建签名图片
    const img = document.createElement('img');
    img.src = dataUrl;
    img.alt = '签名';
    signBox.appendChild(img);
}

/**
 * 加载签名到画布
 * @param {string} dataUrl - 签名图片DataURL
 */
function loadSignatureToCanvas(dataUrl) {
    if (!signatureCanvas || !dataUrl) return;

    fabric.Image.fromURL(dataUrl, (img) => {
        img.set({
            left: 0,
            top: 0,
            selectable: false
        });
        signatureCanvas.add(img);
        signatureCanvas.renderAll();
    });
}

/**
 * 清除指定签名
 * @param {string} type - 签名类型
 */
function clearSignatureByType(type) {
    AccidentData.signatures[type] = null;
    quickSave();

    // 重置显示
    const signBox = document.getElementById(`${type}Sign`);
    if (signBox) {
        signBox.innerHTML = '<span class="placeholder">点击签名</span>';
    }
}

/**
 * 检查是否所有签名已完成
 */
function checkAllSignaturesComplete() {
    return AccidentData.signatures.investigator &&
           AccidentData.signatures.drawer &&
           AccidentData.signatures.witness;
}

/**
 * 获取签名状态
 */
function getSignatureStatus() {
    return {
        investigator: !!AccidentData.signatures.investigator,
        drawer: !!AccidentData.signatures.drawer,
        witness: !!AccidentData.signatures.witness
    };
}

/**
 * 加载已保存的签名
 */
function loadSavedSignatures() {
    ['investigator', 'drawer', 'witness'].forEach(type => {
        const signature = AccidentData.signatures[type];
        if (signature) {
            updateSignatureDisplay(type, signature);
        }
    });
}

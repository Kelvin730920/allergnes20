// 主要功能
let currentSupport = 1; // 當前支數
const threshold = {
    'leave-on': 0.001, // 駐留型 0.001%
    'rinse-off': 0.01  // 沖洗型 0.01%
};

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initAllergenTable();
    initEventListeners();
    updateRatioInputs();
});

// 初始化過敏原表格
function initAllergenTable() {
    const tbody = document.getElementById('allergenTableBody');
    tbody.innerHTML = '';
    
    allergens.forEach((allergen, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${allergen.name}</td>
            <td>${allergen.cas}</td>
            <td><input type="number" class="allergen-input" data-index="${index}" step="0.01" min="0" max="100" value="0"></td>
            <td class="final-concentration" data-index="${index}">0.0000</td>
            <td class="label-required" data-index="${index}">否</td>
        `;
        tbody.appendChild(row);
    });
}

// 初始化事件監聽
function initEventListeners() {
    // 支數按鈕
    document.querySelectorAll('.support-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.support-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentSupport = parseInt(this.dataset.support);
            updateRatioInputs();
        });
    });

    // 濃度輸入變化時自動計算
    document.getElementById('concentration').addEventListener('input', calculateConcentrations);
    
    // 過敏原含量輸入變化時自動計算
    document.querySelectorAll('.allergen-input').forEach(input => {
        input.addEventListener('input', calculateConcentrations);
    });

    // 分析按鈕
    document.getElementById('analyzeBtn').addEventListener('click', analyzeLabeling);

    // 複製按鈕
    document.getElementById('copyBtn').addEventListener('click', copyLabeling);

    // 下載報告按鈕
    document.getElementById('downloadBtn').addEventListener('click', downloadReport);
}

// 更新香精權比輸入
function updateRatioInputs() {
    const container = document.getElementById('ratioInputs');
    container.innerHTML = '';
    
    const labels = ['A', 'B', 'C'];
    const defaultRatios = currentSupport === 1 ? [100] : 
                         currentSupport === 2 ? [50, 50] : 
                         [33.33, 33.33, 33.34];
    
    for (let i = 0; i < currentSupport; i++) {
        const div = document.createElement('div');
        div.className = 'ratio-item';
        div.innerHTML = `
            <label>香精${labels[i]}名稱：</label>
            <input type="text" class="ratio-name" data-index="${i}" placeholder="香精${labels[i]}">
            <label>比例：</label>
            <input type="number" class="ratio-value" data-index="${i}" step="0.01" min="0" value="${defaultRatios[i]}">
            <span>%</span>
        `;
        container.appendChild(div);
    }
}

// 計算濃度
function calculateConcentrations() {
    const concentration = parseFloat(document.getElementById('concentration').value) || 0;
    const productType = document.getElementById('productType').value;
    const limitValue = threshold[productType];
    
    document.querySelectorAll('.allergen-input').forEach(input => {
        const index = input.dataset.index;
        const allergenContent = parseFloat(input.value) || 0;
        
        // 計算總成品濃度 = 香精濃度 × 過敏原含量 / 100
        const finalConc = (concentration * allergenContent / 100);
        
        // 更新顯示
        const finalCell = document.querySelector(`.final-concentration[data-index="${index}"]`);
        finalCell.textContent = finalConc.toFixed(4);
        
        // 判斷是否需要標示
        const labelCell = document.querySelector(`.label-required[data-index="${index}"]`);
        if (finalConc >= limitValue) {
            labelCell.textContent = '是';
            labelCell.style.color = '#e74c3c';
            labelCell.style.fontWeight = 'bold';
        } else {
            labelCell.textContent = '否';
            labelCell.style.color = '#27ae60';
            labelCell.style.fontWeight = 'normal';
        }
    });
}

// 分析標示
function analyzeLabeling() {
    const productType = document.getElementById('productType').value;
    const limitValue = threshold[productType];
    const requiredLabels = [];
    
    document.querySelectorAll('.allergen-input').forEach(input => {
        const index = input.dataset.index;
        const finalConc = parseFloat(document.querySelector(`.final-concentration[data-index="${index}"]`).textContent);
        
        if (finalConc >= limitValue) {
            // 提取英文名稱（括號前的部分）
            const fullName = allergens[index].name;
            const englishName = fullName.split('(')[0].trim();
            requiredLabels.push(englishName);
        }
    });
    
    const resultSection = document.getElementById('resultSection');
    const resultContent = document.getElementById('resultContent');
    
    if (requiredLabels.length > 0) {
        resultContent.innerHTML = `
            <p><strong>需要標示的過敏原成分：</strong></p>
            <div class="label-list">${requiredLabels.join(', ')}</div>
            <p class="note">標示閾值：${productType === 'leave-on' ? '駐留型 0.001%' : '沖洗型 0.01%'}</p>
        `;
        resultSection.style.display = 'block';
    } else {
        resultContent.innerHTML = `
            <p class="no-label">此配方無需標示過敏原成分</p>
            <p class="note">標示閾值：${productType === 'leave-on' ? '駐留型 0.001%' : '沖洗型 0.01%'}</p>
        `;
        resultSection.style.display = 'block';
    }
    
    // 滾動到結果區域
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// 複製標示項目
function copyLabeling() {
    const labelList = document.querySelector('.label-list');
    if (labelList) {
        const text = labelList.textContent;
        navigator.clipboard.writeText(text).then(() => {
            const btn = document.getElementById('copyBtn');
            const originalText = btn.textContent;
            btn.textContent = '已複製！';
            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
        }).catch(err => {
            alert('複製失敗，請手動複製');
        });
    }
}

// 下載報告
function downloadReport() {
    const productName = document.getElementById('productName').value || '未命名產品';
    const productType = document.getElementById('productType').value;
    const concentration = document.getElementById('concentration').value;
    const productTypeText = productType === 'leave-on' ? '駐留型' : '沖洗型';
    
    let report = `SCENTAR 香精過敏原標示報告\n`;
    report += `=====================================\n\n`;
    report += `產品名稱：${productName}\n`;
    report += `產品型態：${productTypeText}\n`;
    report += `香精濃度：${concentration}%\n`;
    report += `支數：${currentSupport}支香精\n`;
    report += `生成日期：${new Date().toLocaleString('zh-TW')}\n\n`;
    
    // 香精權比
    report += `香精配方比例：\n`;
    document.querySelectorAll('.ratio-name').forEach((input, index) => {
        const name = input.value || `香精${['A', 'B', 'C'][index]}`;
        const ratio = document.querySelectorAll('.ratio-value')[index].value;
        report += `  ${name}: ${ratio}%\n`;
    });
    report += `\n`;
    
    // 過敏原列表
    report += `過敏原成分分析：\n`;
    report += `成分名稱\tCAS No.\t含量(%)\t總成品濃度(%)\t是否需標示\n`;
    
    allergens.forEach((allergen, index) => {
        const content = document.querySelectorAll('.allergen-input')[index].value;
        const finalConc = document.querySelector(`.final-concentration[data-index="${index}"]`).textContent;
        const required = document.querySelector(`.label-required[data-index="${index}"]`).textContent;
        
        if (parseFloat(content) > 0) {
            report += `${allergen.name}\t${allergen.cas}\t${content}\t${finalConc}\t${required}\n`;
        }
    });
    
    report += `\n`;
    
    // 需標示項目
    const labelList = document.querySelector('.label-list');
    if (labelList) {
        report += `需標示項目：\n${labelList.textContent}\n`;
    } else {
        report += `需標示項目：無\n`;
    }
    
    // 創建下載
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${productName}_過敏原報告_${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

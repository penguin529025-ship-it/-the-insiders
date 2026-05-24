let audioCtx = null;
let analyser = null;
let source = null;
let audioStream = null;

let currentState = "INIT"; 
let waveRadius = 75;       
let spectrumData = new Uint8Array(32); 
let currentVolume = 0;

function setup() {
    // 【核心修正】：直接抓取手機硬體螢幕的「實際寬高」，完美滿版，避開 vh 排版陷阱
    let canvas = createCanvas(windowWidth, windowHeight);
    canvas.position(0, 0); // 強制定位於左上角
    
    noFill();
    strokeWeight(2); 
    frameRate(30);   
}

function draw() {
    background(10, 11, 13); 

    // 將同心圓的重心設定在螢幕正中央（稍微偏上一點，避開下方按鈕）
    let centerX = width / 2;
    let centerY = height * 0.45;

    if (currentState === "INIT") {
        stroke(0, 255, 240, 100); 
        drawBaseCircles(centerX, centerY); 
    } 
    else if (currentState === "RECORDING") {
        if (analyser) {
            analyser.getByteFrequencyData(spectrumData);
            let total = 0;
            for (let i = 0; i < spectrumData.length; i++) {
                total += spectrumData[i];
            }
            currentVolume = (total / spectrumData.length / 255) + 0.01; 
        }

        for (let i = 0; i < 4; i++) {
            let currentRadius = waveRadius * (i + 1) * 0.75 + (currentVolume * 150);
            stroke(0, 255, 240, 255 - (i * 50)); 
            
            beginShape();
            for (let a = 0; a < TWO_PI; a += 0.05) {
                let index = Math.floor(map(a, 0, TWO_PI, 0, spectrumData.length / 2));
                let amp = spectrumData[index] || 0;
                
                let offset = map(amp, 0, 255, 0, currentRadius * 0.35);
                let n = noise(cos(a) + 1, sin(a) + 1, frameCount * 0.05) * (currentVolume * 40);
                
                let r = currentRadius + offset + n;
                let x = centerX + r * cos(a);
                let y = centerY + r * sin(a);
                vertex(x, y);
            }
            endShape(CLOSE);
        }
    }
}

function drawBaseCircles(cx, cy) {
    for (let i = 0; i < 4; i++) {
        let r = waveRadius * (i + 1) * 0.75;
        beginShape();
        for(let a = 0; a < TWO_PI; a += 0.1){
            let n = noise(cos(a) + i, sin(a) + i, frameCount * 0.015) * 4;
            let x = cx + (r + n) * cos(a);
            let y = cy + (r + n) * sin(a);
            vertex(x, y);
        }
        endShape(CLOSE);
    }
}

function handleInteraction() {
    let btn = document.getElementById('action-btn');
    let txt = document.getElementById('status-text');
    let img = document.getElementById('save-image');

    if (currentState === "INIT") {
        loop(); 
        navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then(function(stream) {
            audioStream = stream;
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64; 
            
            source = audioCtx.createMediaStreamSource(stream);
            source.connect(analyser); 
            
            currentState = "RECORDING";
            btn.innerText = "停止並生成圖章";
            btn.className = "btn recording"; 
            txt.innerHTML = "正在即時轉譯您的聲聲波動...<br>請持續對著手機說話。";
        })
        .catch(function(err) {
            console.error(err);
            alert("麥克風啟動失敗！請確認網址開頭為 https:// 並在手機設定中開啟權限。");
        });
    } 
    else if (currentState === "RECORDING") {
        if (audioStream) audioStream.getTracks().forEach(track => track.stop());
        if (audioCtx) audioCtx.close();
        
        currentState = "DONE";
        noLoop(); 

        let canvasEl = document.getElementById('defaultCanvas0');
        if (canvasEl) {
            let dataURL = canvasEl.toDataURL('image/png');
            img.src = dataURL;
            img.style.display = "block"; 
        }

        btn.innerText = "重新採集";
        btn.className = "btn done";
        txt.innerHTML = "<strong style='color:#00FF66;'>圖章生成成功！</strong><br>上方圖卡已轉為實體圖片，請【長按畫面】儲存至相簿。";
    } 
    else if (currentState === "DONE") {
        img.style.display = "none";
        img.src = "";
        btn.innerText = "開啟麥克風";
        btn.className = "btn";
        txt.innerHTML = "點擊下方按鈕並開始說話<br>即可採集您與集體的專屬水波紋圖章";
        currentState = "INIT";
        loop(); 
    }
}

function windowResized() {
    if (currentState !== "DONE") {
        resizeCanvas(windowWidth, windowHeight);
    }
}

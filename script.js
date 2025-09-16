const slider = document.getElementById('depthSlider');
const plunger = document.getElementById('plunger');
const pressureDisplay = document.getElementById('pressure');
const scale = document.getElementById('scale');
const resetButton = document.getElementById('resetButton');
const rig = document.getElementById('rig');
const dropZone = document.getElementById('drop-zone');
const sensorPool = document.getElementById('sensor-pool');

const volumeDisplay = document.getElementById('volumeDisplay');

const canvas = document.getElementById('pressureVolumeChart');
const ctx = canvas.getContext('2d');
let chartData = [];

const measureButton = document.getElementById('measureButton');
const dataTableBody = document.getElementById('dataTableBody');

const continuousMeasureButton = document.getElementById('continuousMeasureButton');
let isContinuousMeasuring = false;

let isDropped = false;
let initialVolume;
const initialPressure = 1.0;

let isDragging = false;
let currentX;
let currentY;
let initialX;
let initialY;
let xOffset = 0;
let yOffset = 0;

for (let i = 1; i < 100; i++) {
  if (i % 10 === 0) continue;
  if (i % 5 === 0) {
    const midtick = document.createElement('div');
    midtick.className = 'midtick';
    midtick.style.bottom = `${i}%`;
    scale.appendChild(midtick);
  } else {
    const subtick = document.createElement('div');
    subtick.className = 'subtick';
    subtick.style.bottom = `${i}%`;
    scale.appendChild(subtick);
  }
}

const MAX_VOLUME = 100;
const MIN_VOLUME = 0;
const MAX_SLIDER_VALUE = 400;
const BARREL_TOP = 200;
const PLUNGER_MAX_TRAVEL = 300;

// --- slider 이벤트 리스너 수정 ---
slider.addEventListener('input', () => {
  updatePlungerPosition();
  if (isDropped) {
    updatePressure(); 
    
    // 연속 측정 모드가 활성화되었을 때만 자동으로 데이터 추가
    if (isContinuousMeasuring) {
      // !!! 중요: 여기서 chartData = []; 코드를 삭제하여 데이터가 누적되도록 함 !!!
      addDataPoint();
    }
  }
  updateVolumeDisplay();
});

resetButton.addEventListener('click', () => {
  slider.value = 200;
  updatePlungerPosition();

  const sensorPoolRect = sensorPool.getBoundingClientRect();
  const rigWidth = rig.offsetWidth;
  const rigHeight = rig.offsetHeight;
  
  const initialLeft = sensorPoolRect.left + (sensorPoolRect.width / 2) - (rigWidth / 2);
  const initialTop = sensorPoolRect.top + (sensorPoolRect.height / 2) - (rigHeight / 2);
  
  rig.style.position = 'absolute';
  rig.style.left = `${initialLeft}px`;
  rig.style.top = `${initialTop}px`;

  xOffset = initialLeft;
  yOffset = initialTop;
  
  isDropped = false;
  pressureDisplay.textContent = '0.00';
  
  updateVolumeDisplay();

  chartData = [];
  drawChart();
  updateTable();
  
  stopContinuousMeasurement();
});

measureButton.addEventListener('click', () => {
  if (isDropped) {
    addDataPoint();
  } else {
    alert("압력 센서를 주사기 입구에 먼저 연결해주세요!");
  }
});

continuousMeasureButton.addEventListener('click', () => {
  if (!isDropped) {
    alert("압력 센서를 주사기 입구에 먼저 연결해주세요!");
    return;
  }
  
  isContinuousMeasuring = !isContinuousMeasuring; 

  if (isContinuousMeasuring) {
    continuousMeasureButton.textContent = '측정 중지';
    continuousMeasureButton.style.backgroundColor = '#d9534f'; 
    measureButton.disabled = true; 
    
    // 연속 측정을 새로 시작할 때 기존 데이터 초기화
    chartData = []; 
    updateTable();
    addDataPoint(); 
  } else {
    stopContinuousMeasurement();
  }
});

function addDataPoint() {
  const currentVolume = calculateVolume();
  const pressure = (initialPressure * initialVolume) / currentVolume;
  
  chartData.push({ volume: currentVolume, pressure: pressure });
  
  drawChart();
  updateTable();
}

function stopContinuousMeasurement() {
    isContinuousMeasuring = false;
    continuousMeasureButton.textContent = '연속 측정';
    continuousMeasureButton.style.backgroundColor = ''; 
    measureButton.disabled = false; 
}

function updateTable() {
  dataTableBody.innerHTML = '';

  const dataToShow = chartData;

  dataToShow.forEach((dataPoint, index) => {
    const row = document.createElement('tr');

    const indexCell = document.createElement('td');
    indexCell.textContent = index + 1;

    const volumeCell = document.createElement('td');
    volumeCell.textContent = dataPoint.volume.toFixed(2);

    const pressureCell = document.createElement('td');
    pressureCell.textContent = dataPoint.pressure.toFixed(2);

    row.appendChild(indexCell);
    row.appendChild(volumeCell);
    row.appendChild(pressureCell);

    dataTableBody.appendChild(row);
  });
}

function updatePlungerPosition() {
  const sliderValue = parseInt(slider.value);
  const barrelHeight = 400;
  const plungerMaxTravel = barrelHeight - 100;
  const plungerTranslateY = (sliderValue - (MAX_SLIDER_VALUE / 2)) * (plungerMaxTravel / MAX_SLIDER_VALUE);
  plunger.style.transform = `translateY(${plungerTranslateY}px)`;
}

function calculateVolume() {
  const sliderValue = parseInt(slider.value);
  const volumeRange = MAX_VOLUME - MIN_VOLUME;
  const volume = MIN_VOLUME + (sliderValue / MAX_SLIDER_VALUE) * volumeRange;
  return Math.max(0.1, volume); 
}

function updatePressure() {
  const currentVolume = calculateVolume();
  const pressure = (initialPressure * initialVolume) / currentVolume;
  pressureDisplay.textContent = pressure.toFixed(2);
}

function updateVolumeDisplay() {
  const currentVolume = calculateVolume();
  volumeDisplay.textContent = `부피: ${currentVolume.toFixed(2)} mL`;
}

rig.addEventListener('dragstart', (e) => {
  e.dataTransfer.setData('text/plain', 'rig');
});

rig.addEventListener('touchstart', (e) => {
    isDragging = true;
    initialX = e.touches[0].clientX - xOffset;
    initialY = e.touches[0].clientY - yOffset;
    rig.style.position = 'absolute';
});

rig.addEventListener('touchmove', (e) => {
    if (isDragging) {
        e.preventDefault();
        currentX = e.touches[0].clientX - initialX;
        currentY = e.touches[0].clientY - initialY;
        rig.style.left = `${currentX}px`;
        rig.style.top = `${currentY}px`;
        xOffset = currentX;
        yOffset = currentY;
    }
});

rig.addEventListener('touchend', (e) => {
    isDragging = false;
    const dropZoneRect = dropZone.getBoundingClientRect();
    const sensorPoolRect = sensorPool.getBoundingClientRect();
    const rigRect = rig.getBoundingClientRect();
    
    const rigCenterX = rigRect.left + rigRect.width / 2;
    const rigCenterY = rigRect.top + rigRect.height / 2;

    if (rigCenterX >= dropZoneRect.left && rigCenterX <= dropZoneRect.right && rigCenterY >= dropZoneRect.top && rigCenterY <= dropZoneRect.bottom) {
        handleDrop(e, dropZone);
    } else if (rigCenterX >= sensorPoolRect.left && rigCenterX <= sensorPoolRect.right && rigCenterY >= sensorPoolRect.top && rigCenterY <= sensorPoolRect.bottom) {
        handleDrop(e, sensorPool);
    }
});

function handleDrop(e, targetElement) {
  e.preventDefault();
  
  const targetRect = targetElement.getBoundingClientRect();
  const newLeft = targetRect.left + (targetRect.width / 2) - (rig.offsetWidth / 2);
  const newTop = targetRect.top + (targetRect.height / 2) - (rig.offsetHeight / 2);
  
  rig.style.position = 'absolute';
  rig.style.left = `${newLeft}px`;
  rig.style.top = `${newTop}px`;
  
  xOffset = newLeft;
  yOffset = newTop;
  
  isDropped = (targetElement.id === 'drop-zone');
  if (isDropped) {
    initialVolume = calculateVolume();
    updatePressure();
  } else {
    pressureDisplay.textContent = '0.00';
    chartData = [];
    drawChart();
    updateTable();
    stopContinuousMeasurement();
  }
}

dropZone.addEventListener('dragover', (e) => e.preventDefault());
dropZone.addEventListener('drop', (e) => handleDrop(e, dropZone));
sensorPool.addEventListener('dragover', (e) => e.preventDefault());
sensorPool.addEventListener('drop', (e) => handleDrop(e, sensorPool));

document.addEventListener('DOMContentLoaded', () => {
  const sensorPoolRect = sensorPool.getBoundingClientRect();
  const rigWidth = rig.offsetWidth;
  const rigHeight = rig.offsetHeight;
  
  const initialLeft = sensorPoolRect.left + (sensorPoolRect.width / 2) - (rigWidth / 2);
  const initialTop = sensorPoolRect.top + (sensorPoolRect.height / 2) - (rigHeight / 2);
  
  rig.style.position = 'absolute';
  rig.style.left = `${initialLeft}px`;
  rig.style.top = `${initialTop}px`;
  
  xOffset = initialLeft;
  yOffset = initialTop;
  
  isDropped = false;
  pressureDisplay.textContent = '0.00';
  
  updateVolumeDisplay();
  drawChart();
});

let isPlungerDragging = false;
let plungerStartPosY = 0;
let sliderStartValue = 0;

plunger.addEventListener('mousedown', (e) => {
  isPlungerDragging = true;
  plungerStartPosY = e.clientY;
  sliderStartValue = slider.value;
  plunger.style.cursor = 'grabbing';
  plunger.style.transition = 'none';
});

document.addEventListener('mousemove', (e) => {
  if (isPlungerDragging) {
    e.preventDefault(); 
    const deltaY = e.clientY - plungerStartPosY;
    const sliderDelta = (deltaY / PLUNGER_MAX_TRAVEL) * MAX_SLIDER_VALUE;
    let newSliderValue = parseInt(sliderStartValue) + sliderDelta;
    newSliderValue = Math.max(0, Math.min(MAX_SLIDER_VALUE, newSliderValue));
    slider.value = newSliderValue;
    
    slider.dispatchEvent(new Event('input'));
  }
});

document.addEventListener('mouseup', () => {
  isPlungerDragging = false;
  plunger.style.cursor = 'grab';
  plunger.style.transition = 'transform 0.3s ease';
});

plunger.addEventListener('touchstart', (e) => {
  e.preventDefault(); 
  e.stopPropagation(); 
  isPlungerDragging = true;
  plungerStartPosY = e.touches[0].clientY;
  sliderStartValue = slider.value;
  plunger.style.cursor = 'grabbing';
  plunger.style.transition = 'none';
});

plunger.addEventListener('touchmove', (e) => {
  if (isPlungerDragging) {
    e.preventDefault(); 
    e.stopPropagation(); 
    const deltaY = e.touches[0].clientY - plungerStartPosY;
    const sliderDelta = (deltaY / PLUNGER_MAX_TRAVEL) * MAX_SLIDER_VALUE;
    let newSliderValue = parseInt(sliderStartValue) + sliderDelta;
    newSliderValue = Math.max(0, Math.min(MAX_SLIDER_VALUE, newSliderValue));
    slider.value = newSliderValue;

    slider.dispatchEvent(new Event('input'));
  }
});

plunger.addEventListener('touchend', () => {
  isPlungerDragging = false;
  plunger.style.cursor = 'grab';
  plunger.style.transition = 'transform 0.3s ease';
});

updatePlungerPosition();
pressureDisplay.textContent = '0.00';

function drawChart() {
  const padding = 50;
  const chartWidth = canvas.width - 2 * padding;
  const chartHeight = canvas.height - 2 * padding;
  const fixedMaxPressure = 5; 
  const maxVolume = MAX_VOLUME; 

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, canvas.height - padding); 
  ctx.lineTo(canvas.width - padding, canvas.height - padding);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#000';
  ctx.font = '14px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('부피 (mL)', padding + chartWidth / 2, canvas.height - 15);
  ctx.save();
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('압력 (atm)', -canvas.height / 2, 20);
  ctx.restore();
  
  ctx.textAlign = 'center';
  for (let i = 0; i <= 10; i++) {
    const volume = i * (maxVolume / 10);
    const x = padding + (volume / maxVolume) * chartWidth;
    ctx.fillText(volume, x, canvas.height - padding + 20);
    ctx.beginPath();
    ctx.moveTo(x, canvas.height - padding);
    ctx.lineTo(x, canvas.height - padding + 5);
    ctx.stroke();
  }

  ctx.textAlign = 'right';
  const numYTicks = 5;
  for (let i = 0; i <= numYTicks; i++) {
    const pressure = i * (fixedMaxPressure / numYTicks);
    const y = canvas.height - padding - (pressure / fixedMaxPressure) * chartHeight;
    ctx.fillText(pressure.toFixed(1), padding - 10, y + 4);
    ctx.beginPath();
    ctx.moveTo(padding - 5, y);
    ctx.lineTo(padding, y);
    ctx.stroke();
  }

  if (chartData.length === 0) {
    return;
  }

  ctx.beginPath();
  ctx.strokeStyle = '#ff0000'; 
  ctx.fillStyle = '#ff0000';   
  ctx.lineWidth = 2;

  const sortedData = [...chartData].sort((a, b) => a.volume - b.volume);

  sortedData.forEach((point, index) => {
    const x = padding + (point.volume / maxVolume) * chartWidth;
    const y = canvas.height - padding - (point.pressure / fixedMaxPressure) * chartHeight;
    
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.moveTo(x,y); 
  });

  ctx.stroke();
}
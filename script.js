let histogramInstance = null;
let polygonInstance = null;
let ogiveInstance = null;
let lastAnalysisState = null;
let currentStdMode = 'sample';

function hitungDesimal(num) {
    if (!Number.isFinite(num) || Number.isInteger(num)) {
        return 0;
    }
    const str = String(num).toLowerCase();
    if (str.includes('e-')) {
        const exp = Number(str.split('e-')[1]);
        return Math.min(4, Number.isFinite(exp) ? exp : 4);
    }
    const parts = str.split('.');
    return parts.length > 1 ? Math.min(4, parts[1].length) : 0;
}

function bulatkan(val, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.round((val + Number.EPSILON) * factor) / factor;
}

function formatBatas(val, decimals) {
    return decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
}

function bangunKelasFrekuensi(sortedData) {
    const n = sortedData.length;
    const min = sortedData[0];
    const max = sortedData[n - 1];
    const decimals = sortedData.reduce((maxDec, val) => Math.max(maxDec, hitungDesimal(val)), 0);
    const scale = Math.pow(10, decimals);
    const unit = Math.pow(10, -decimals);
    const halfUnit = unit / 2;
    const range = bulatkan(max - min, decimals);

    const kelasList = [];
    let p = unit;

    if (range === 0) {
        const limitBawah = bulatkan(min, decimals);
        const limitAtas = bulatkan(max, decimals);
        kelasList.push({
            index: 1,
            limitBawah,
            limitAtas,
            label: `${formatBatas(limitBawah, decimals)} - ${formatBatas(limitAtas, decimals)}`,
            mid: limitBawah,
            frekuensi: n,
            tb: bulatkan(limitBawah - halfUnit, decimals + 1),
            ta: bulatkan(limitAtas + halfUnit, decimals + 1),
            fkKurang: n,
            fkLebih: n
        });
    } else {
        const kSturges = Math.max(1, Math.round(1 + 3.322 * Math.log10(n)));
        p = Math.max(unit, Math.ceil(((range + unit) / kSturges) * scale - 1e-9) / scale);
        p = bulatkan(p, decimals);

        let limitBawah = bulatkan(min, decimals);
        let safetyCounter = 0;

        while (limitBawah <= max + 1e-9 && safetyCounter < 1000) {
            const limitAtas = bulatkan(limitBawah + p - unit, decimals);
            const tb = bulatkan(limitBawah - halfUnit, decimals + 1);
            const ta = bulatkan(limitAtas + halfUnit, decimals + 1);
            const mid = bulatkan((limitBawah + limitAtas) / 2, decimals + 1);

            kelasList.push({
                index: kelasList.length + 1,
                limitBawah,
                limitAtas,
                label: `${formatBatas(limitBawah, decimals)} - ${formatBatas(limitAtas, decimals)}`,
                mid,
                frekuensi: 0,
                tb,
                ta,
                fkKurang: 0,
                fkLebih: 0
            });

            if (limitAtas >= max - 1e-9) {
                break;
            }
            limitBawah = bulatkan(limitAtas + unit, decimals);
            safetyCounter += 1;
        }

        sortedData.forEach(value => {
            let target = kelasList[kelasList.length - 1];
            for (let idx = 0; idx < kelasList.length - 1; idx++) {
                if (value < kelasList[idx].ta) {
                    target = kelasList[idx];
                    break;
                }
            }
            target.frekuensi += 1;
        });

        let kumulatifKurang = 0;
        let sisaKumulatifLebih = n;
        kelasList.forEach(kelas => {
            kumulatifKurang += kelas.frekuensi;
            kelas.fkKurang = kumulatifKurang;
            kelas.fkLebih = sisaKumulatifLebih;
            sisaKumulatifLebih -= kelas.frekuensi;
        });
    }

    return {
        n,
        min,
        max,
        range,
        decimals,
        unit,
        k: kelasList.length,
        p,
        kelasList
    };
}

function hitungLetakTunggal(sortedData, i, m) {
    const n = sortedData.length;
    const pos = Math.min(n, Math.max(1, (i * (n + 1)) / m));
    const lowerIdx = Math.floor(pos);
    const fraction = pos - lowerIdx;

    if (fraction === 0 || lowerIdx >= n) {
        return sortedData[lowerIdx - 1];
    }
    return sortedData[lowerIdx - 1] + fraction * (sortedData[lowerIdx] - sortedData[lowerIdx - 1]);
}

function hitungLetakKelompok(kelasList, n, p, i, m) {
    const targetPos = (i / m) * n;
    const kelas = kelasList.find(item => item.fkKurang >= targetPos && item.frekuensi > 0)
        || kelasList.find(item => item.frekuensi > 0)
        || kelasList[0];

    if (kelasList.length === 1 && kelas.limitBawah === kelas.limitAtas) {
        return {
            nilai: kelas.mid,
            kelasIndex: kelas.index,
            interval: kelas.label
        };
    }

    const fkk = kelas.fkKurang - kelas.frekuensi;
    const nilai = kelas.tb + ((targetPos - fkk) / kelas.frekuensi) * p;

    return {
        nilai,
        kelasIndex: kelas.index,
        interval: kelas.label
    };
}

function hitungUkuranPenyimpangan({
    sortedData,
    kelasList,
    meanTunggal,
    meanKelompok,
    kuartilTunggal,
    kuartilKelompok,
    stdMode = 'sample'
}) {
    const n = sortedData.length;
    const pembagiStd = stdMode === 'population' ? n : n - 1;

    const rentanganTunggal = sortedData[n - 1] - sortedData[0];
    const rentanganKelompok = kelasList[kelasList.length - 1].mid - kelasList[0].mid;

    const rentanganKuartilTunggal = kuartilTunggal.q3 - kuartilTunggal.q1;
    const rentanganKuartilKelompok = kuartilKelompok.q3 - kuartilKelompok.q1;

    const simpanganAntarKuartilTunggal = rentanganKuartilTunggal / 2;
    const simpanganAntarKuartilKelompok = rentanganKuartilKelompok / 2;

    const srTunggal = sortedData.reduce((sum, val) => sum + Math.abs(val - meanTunggal), 0) / n;
    const srKelompok = kelasList.reduce(
        (sum, kelas) => sum + kelas.frekuensi * Math.abs(kelas.mid - meanKelompok),
        0
    ) / n;

    const sumSqTunggal = sortedData.reduce((sum, val) => sum + Math.pow(val - meanTunggal, 2), 0);
    const sumSqKelompok = kelasList.reduce(
        (sum, kelas) => sum + kelas.frekuensi * Math.pow(kelas.mid - meanKelompok, 2),
        0
    );

    const simpanganBakuTunggal = Math.sqrt(sumSqTunggal / pembagiStd);
    const simpanganBakuKelompok = Math.sqrt(sumSqKelompok / pembagiStd);

    return {
        stdMode,
        rentangan: {
            tunggal: rentanganTunggal,
            kelompok: rentanganKelompok
        },
        rentanganKuartil: {
            tunggal: rentanganKuartilTunggal,
            kelompok: rentanganKuartilKelompok
        },
        simpanganAntarKuartil: {
            tunggal: simpanganAntarKuartilTunggal,
            kelompok: simpanganAntarKuartilKelompok
        },
        simpanganRataRata: {
            tunggal: srTunggal,
            kelompok: srKelompok
        },
        simpanganBaku: {
            tunggal: simpanganBakuTunggal,
            kelompok: simpanganBakuKelompok
        }
    };
}

function prosesData() {
    const inputTeks = document.getElementById('dataInput').value;
    const data = inputTeks
        .split(/[\s,]+/)
        .map(item => item.trim())
        .filter(item => item !== '')
        .map(item => Number(item))
        .filter(Number.isFinite);

    if (data.length < 2) {
        alert("Harap masukkan minimal 2 angka yang valid!");
        return;
    }

    data.sort((a, b) => a - b);

    const { n, min, max, range, decimals, k, p, kelasList } = bangunKelasFrekuensi(data);
    const meanTunggal = data.reduce((sum, value) => sum + value, 0) / n;

    const freqMap = new Map();
    data.forEach(value => freqMap.set(value, (freqMap.get(value) || 0) + 1));
    const maxFreq = Math.max(...freqMap.values());
    const modusTunggalList = [...freqMap.entries()]
        .filter(([, frequency]) => frequency === maxFreq)
        .map(([value]) => value);
    const strModusTunggal = maxFreq === 1
        ? "Tidak ada modus"
        : modusTunggalList.join(", ");

    const nilaiPositif = data.every(value => value > 0);
    const ukurTunggal = nilaiPositif
        ? Math.pow(10, data.reduce((sum, value) => sum + Math.log10(value), 0) / n).toFixed(2)
        : "Tidak dapat dihitung (semua nilai harus > 0)";
    const harmonikTunggal = nilaiPositif
        ? (n / data.reduce((sum, value) => sum + (1 / value), 0)).toFixed(2)
        : "Tidak dapat dihitung (semua nilai harus > 0)";

    let sumFX = 0;
    let sumFXLogX = 0;
    let sumFXDivX = 0;
    const labelInterval = [];
    const dataFrekuensi = [];

    kelasList.forEach(kelas => {
        labelInterval.push(kelas.label);
        dataFrekuensi.push(kelas.frekuensi);
        sumFX += kelas.frekuensi * kelas.mid;
        if (kelas.mid > 0) {
            sumFXLogX += kelas.frekuensi * Math.log10(kelas.mid);
            sumFXDivX += kelas.frekuensi / kelas.mid;
        }
    });

    const meanKelompok = sumFX / n;
    const maxClassIdx = kelasList.reduce(
        (maxIndex, kelas, index, kelasSemua) =>
            kelas.frekuensi > kelasSemua[maxIndex].frekuensi ? index : maxIndex,
        0
    );
    const classModus = kelasList[maxClassIdx];
    const fPrev = maxClassIdx > 0 ? kelasList[maxClassIdx - 1].frekuensi : 0;
    const fNext = maxClassIdx < k - 1 ? kelasList[maxClassIdx + 1].frekuensi : 0;
    const d1 = classModus.frekuensi - fPrev;
    const d2 = classModus.frekuensi - fNext;
    const modusKelompok = d1 + d2 > 0
        ? classModus.tb + (d1 / (d1 + d2)) * p
        : classModus.mid;

    const nilaiKelasPositif = kelasList.every(kelas => kelas.mid > 0);
    const ukurKelompok = nilaiKelasPositif
        ? Math.pow(10, sumFXLogX / n).toFixed(2)
        : "Tidak dapat dihitung (titik tengah kelas harus > 0)";
    const harmonikKelompok = nilaiKelasPositif
        ? (n / sumFXDivX).toFixed(2)
        : "Tidak dapat dihitung (titik tengah kelas harus > 0)";

    const kuartilTunggal = {
        q1: hitungLetakTunggal(data, 1, 4),
        q2: hitungLetakTunggal(data, 2, 4),
        q3: hitungLetakTunggal(data, 3, 4)
    };
    const kuartilKelompokObj = {
        q1: hitungLetakKelompok(kelasList, n, p, 1, 4),
        q2: hitungLetakKelompok(kelasList, n, p, 2, 4),
        q3: hitungLetakKelompok(kelasList, n, p, 3, 4)
    };
    const kuartilKelompok = {
        q1: kuartilKelompokObj.q1.nilai,
        q2: kuartilKelompokObj.q2.nilai,
        q3: kuartilKelompokObj.q3.nilai
    };

    lastAnalysisState = {
        sortedData: data,
        kelasList,
        n,
        p,
        decimals,
        meanTunggal,
        meanKelompok,
        kuartilTunggal,
        kuartilKelompok
    };

    const ogiveLabels = [kelasList[0].tb];
    const dataOgivePositif = [0];
    const dataOgiveNegatif = [n];
    const tableRows = [];

    kelasList.forEach(kelas => {
        ogiveLabels.push(kelas.ta);
        dataOgivePositif.push(kelas.fkKurang);
        dataOgiveNegatif.push(kelas.fkLebih - kelas.frekuensi);

        tableRows.push(`
            <tr>
                <td>${kelas.index}</td>
                <td><strong>${kelas.label}</strong></td>
                <td>${kelas.mid}</td>
                <td>${kelas.frekuensi}</td>
                <td>${((kelas.frekuensi / n) * 100).toFixed(1)}%</td>
                <td>${kelas.fkKurang}</td>
                <td>${kelas.fkLebih}</td>
                <td>${((kelas.fkKurang / n) * 100).toFixed(1)}%</td>
            </tr>
        `);
    });

    document.getElementById('tableBody').innerHTML = tableRows.join('');
    document.getElementById('valN').innerText = n;
    document.getElementById('valMinMax').innerText = `${min} / ${max}`;
    document.getElementById('valrange').innerText = formatBatas(range, decimals);
    document.getElementById('valkelas').innerText = k;
    document.getElementById('valPanjang').innerText = formatBatas(p, decimals);
    document.getElementById('meanTunggal').innerText = meanTunggal.toFixed(2);
    document.getElementById('meanKelompok').innerText = meanKelompok.toFixed(2);
    document.getElementById('modusTunggal').innerText = strModusTunggal;
    document.getElementById('modusKelompok').innerText = modusKelompok.toFixed(2);
    document.getElementById('UkurTunggal').innerText = ukurTunggal;
    document.getElementById('UkurKelompok').innerText = ukurKelompok;
    document.getElementById('HarmonikTunggal').innerText = harmonikTunggal;
    document.getElementById('HarmonikKelompok').innerText = harmonikKelompok;

    document.getElementById('q1Tunggal').innerText = kuartilTunggal.q1.toFixed(2);
    document.getElementById('q1Kelompok').innerText = kuartilKelompok.q1.toFixed(2);
    document.getElementById('q2Tunggal').innerText = kuartilTunggal.q2.toFixed(2);
    document.getElementById('q2Kelompok').innerText = kuartilKelompok.q2.toFixed(2);
    document.getElementById('q3Tunggal').innerText = kuartilTunggal.q3.toFixed(2);
    document.getElementById('q3Kelompok').innerText = kuartilKelompok.q3.toFixed(2);

    renderAllDesilTable();
    updateDesilDisplay();
    updatePersentilDisplay();
    renderDispersionSummary();

    document.getElementById('resultSection').classList.remove('hidden');

    if (typeof Chart === 'undefined') {
        alert("Pustaka Chart.js tidak berhasil dimuat. Tabel dan ringkasan tetap tersedia, tetapi grafik tidak dapat ditampilkan.");
    } else {
        renderChart(labelInterval, dataFrekuensi);
        renderOgiveChart(ogiveLabels, dataOgivePositif, dataOgiveNegatif);
    }
}

function renderAllDesilTable() {
    if (!lastAnalysisState) return;
    const { sortedData, kelasList, n, p } = lastAnalysisState;
    const rows = [];

    for (let i = 1; i <= 9; i++) {
        const tunggal = hitungLetakTunggal(sortedData, i, 10);
        const kelompok = hitungLetakKelompok(kelasList, n, p, i, 10);
        rows.push(`
            <tr>
                <td><strong>Desil ${i} (D${i})</strong></td>
                <td>${tunggal.toFixed(2)}</td>
                <td>${kelompok.nilai.toFixed(2)} <span class="cell-note">(Kelas ${kelompok.kelasIndex}: ${kelompok.interval})</span></td>
            </tr>
        `);
    }

    document.getElementById('allDesilBody').innerHTML = rows.join('');
}

function updateDesilDisplay() {
    if (!lastAnalysisState) return;
    const { sortedData, kelasList, n, p } = lastAnalysisState;
    const selectEl = document.getElementById('desilSelect');
    const desilIndex = Math.min(9, Math.max(1, parseInt(selectEl.value, 10) || 5));

    const tunggal = hitungLetakTunggal(sortedData, desilIndex, 10);
    const kelompok = hitungLetakKelompok(kelasList, n, p, desilIndex, 10);

    document.getElementById('desilTunggalVal').innerText = tunggal.toFixed(2);
    document.getElementById('desilKelompokVal').innerText = kelompok.nilai.toFixed(2);
    document.getElementById('desilKelasInfo').innerText = `Kelas ke-${kelompok.kelasIndex} (${kelompok.interval})`;

    const smallNote = document.getElementById('desilSmallDataNote');
    if (n < 10) {
        smallNote.classList.remove('hidden');
    } else {
        smallNote.classList.add('hidden');
    }
}

function toggleAllDesil() {
    const wrapper = document.getElementById('allDesilWrapper');
    const btn = document.getElementById('btnToggleAllDesil');
    const isHidden = wrapper.classList.toggle('hidden');

    btn.setAttribute('aria-expanded', String(!isHidden));
    btn.innerText = isHidden ? 'Lihat Semua Desil (D1-D9)' : 'Sembunyikan Tabel Desil (D1-D9)';
}

function updatePersentilDisplay() {
    if (!lastAnalysisState) return;
    const { sortedData, kelasList, n, p } = lastAnalysisState;
    const inputEl = document.getElementById('persentilInput');
    const errorEl = document.getElementById('persentilError');
    const rawValue = inputEl.value.trim();
    const parsed = Number(rawValue);

    const isValid = rawValue !== '' && Number.isInteger(parsed) && parsed >= 1 && parsed <= 99;

    document.querySelectorAll('.preset-btn').forEach(btn => {
        const presetVal = Number(btn.dataset.persentil);
        const isActive = isValid && presetVal === parsed;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
    });

    if (!isValid) {
        errorEl.innerText = 'Masukkan bilangan bulat antara 1 sampai 99.';
        errorEl.classList.remove('hidden');
        document.getElementById('persentilTunggalVal').innerText = '-';
        document.getElementById('persentilKelompokVal').innerText = '-';
        document.getElementById('persentilKelasInfo').innerText = '-';
        return;
    }

    errorEl.innerText = '';
    errorEl.classList.add('hidden');

    const tunggal = hitungLetakTunggal(sortedData, parsed, 100);
    const kelompok = hitungLetakKelompok(kelasList, n, p, parsed, 100);

    document.getElementById('persentilTunggalVal').innerText = tunggal.toFixed(2);
    document.getElementById('persentilKelompokVal').innerText = kelompok.nilai.toFixed(2);
    document.getElementById('persentilKelasInfo').innerText = `Kelas ke-${kelompok.kelasIndex} (${kelompok.interval})`;
}

function setStdMode(mode) {
    currentStdMode = mode === 'population' ? 'population' : 'sample';

    const btnSample = document.getElementById('btnStdSample');
    const btnPopulation = document.getElementById('btnStdPopulation');
    if (btnSample && btnPopulation) {
        const isSample = currentStdMode === 'sample';
        btnSample.classList.toggle('active', isSample);
        btnSample.setAttribute('aria-pressed', String(isSample));
        btnPopulation.classList.toggle('active', !isSample);
        btnPopulation.setAttribute('aria-pressed', String(!isSample));
    }

    renderDispersionSummary();
}

function renderDispersionSummary() {
    if (!lastAnalysisState) return;
    const hasil = hitungUkuranPenyimpangan({
        ...lastAnalysisState,
        stdMode: currentStdMode
    });

    document.getElementById('rentanganTunggal').innerText = hasil.rentangan.tunggal.toFixed(2);
    document.getElementById('rentanganKelompok').innerText = hasil.rentangan.kelompok.toFixed(2);
    document.getElementById('rentanganKuartilTunggal').innerText = hasil.rentanganKuartil.tunggal.toFixed(2);
    document.getElementById('rentanganKuartilKelompok').innerText = hasil.rentanganKuartil.kelompok.toFixed(2);
    document.getElementById('simpanganKuartilTunggal').innerText = hasil.simpanganAntarKuartil.tunggal.toFixed(2);
    document.getElementById('simpanganKuartilKelompok').innerText = hasil.simpanganAntarKuartil.kelompok.toFixed(2);
    document.getElementById('simpanganRataTunggal').innerText = hasil.simpanganRataRata.tunggal.toFixed(2);
    document.getElementById('simpanganRataKelompok').innerText = hasil.simpanganRataRata.kelompok.toFixed(2);
    document.getElementById('simpanganBakuTunggal').innerText = hasil.simpanganBaku.tunggal.toFixed(2);
    document.getElementById('simpanganBakuKelompok').innerText = hasil.simpanganBaku.kelompok.toFixed(2);

    const stdLabel = document.getElementById('simpanganBakuLabel');
    if (stdLabel) {
        stdLabel.innerText = currentStdMode === 'sample'
            ? 'Simpangan Baku Sampel (s)'
            : 'Simpangan Baku Populasi (σ)';
    }
}

function renderChart(labels, data) {
    const ctxHistogram = document.getElementById('histogramChart').getContext('2d');
    const ctxPolygon = document.getElementById('polygonChart').getContext('2d');

    if (histogramInstance) histogramInstance.destroy();
    if (polygonInstance) polygonInstance.destroy();

    histogramInstance = new Chart(ctxHistogram, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Frekuensi',
                data,
                borderColor: '#f05a24',
                backgroundColor: 'rgba(240, 90, 36, 0.7)',
                borderWidth: 2.5,
                categoryPercentage: 1.0,
                barPercentage: 1.0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Frekuensi (f)' },
                    ticks: { precision: 0 }
                },
                x: { title: { display: true, text: 'Interval Kelas' } }
            }
        }
    });

    polygonInstance = new Chart(ctxPolygon, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Frekuensi',
                data,
                borderColor: '#e06e1c',
                backgroundColor: 'rgba(240, 90, 36, 0.12)',
                fill: false,
                borderWidth: 3,
                tension: 0.1,
                pointRadius: 5,
                pointBackgroundColor: '#a84a07',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Frekuensi (f)' },
                    ticks: { precision: 0 }
                },
                x: { title: { display: true, text: 'Interval Kelas' } }
            }
        }
    });
}

function renderOgiveChart(labels, ogivePositif, ogiveNegatif) {
    const ctxOgive = document.getElementById('ogiveChart').getContext('2d');
    if (ogiveInstance) ogiveInstance.destroy();

    ogiveInstance = new Chart(ctxOgive, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Ogive Positif (≤)',
                    data: ogivePositif,
                    borderColor: '#2563eb',
                    backgroundColor: '#2563eb',
                    tension: 0.2,
                    fill: false
                },
                {
                    label: 'Ogive Negatif (≥)',
                    data: ogiveNegatif,
                    borderColor: '#dc2626',
                    backgroundColor: '#dc2626',
                    tension: 0.2,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: 'Batas / Tepi Kelas' } },
                y: {
                    title: { display: true, text: 'Frekuensi Kumulatif' },
                    beginAtZero: true
                }
            }
        }
    });
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        const desilSelect = document.getElementById('desilSelect');
        if (desilSelect) {
            desilSelect.addEventListener('change', updateDesilDisplay);
        }

        const btnToggleAllDesil = document.getElementById('btnToggleAllDesil');
        if (btnToggleAllDesil) {
            btnToggleAllDesil.addEventListener('click', toggleAllDesil);
        }

        const persentilInput = document.getElementById('persentilInput');
        if (persentilInput) {
            persentilInput.addEventListener('input', updatePersentilDisplay);
        }

        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!persentilInput) return;
                persentilInput.value = btn.dataset.persentil;
                updatePersentilDisplay();
            });
        });

        const btnStdSample = document.getElementById('btnStdSample');
        if (btnStdSample) {
            btnStdSample.addEventListener('click', () => setStdMode('sample'));
        }

        const btnStdPopulation = document.getElementById('btnStdPopulation');
        if (btnStdPopulation) {
            btnStdPopulation.addEventListener('click', () => setStdMode('population'));
        }
    });
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        bangunKelasFrekuensi,
        hitungLetakTunggal,
        hitungLetakKelompok,
        hitungUkuranPenyimpangan
    };
}

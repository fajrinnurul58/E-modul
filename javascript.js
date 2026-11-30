// State Controls
let currentPage = 1;
const totalPages = 3; // 1: Cover, 2: Akt 1, 3: Akt 2 & Selesai
let isAudioOn = true;
let isMagnifierActive = false;
let zoomLevel = 1.0;

// Sound Effect Flip Audio (Web Audio API Synth)
function playFlipSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // Noise / Swoosh effect simulation for paper flip
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.15);

        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
    } catch(e) {
        console.log('Audio Context Not Allowed');
    }
}

function playClickSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
    } catch(e) {}
}

// Web Speech Synthesis TTS Narration
let indonesianVoice = null;

// Cari suara bahasa Indonesia secara eksplisit (lang saja tidak cukup di banyak browser)
function isIdVoice(v) {
    return v.lang.toLowerCase().replace('_', '-').startsWith('id') || /indonesia/i.test(v.name);
}

function pickIndonesianVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;

    const saved = (() => { try { return localStorage.getItem('voiceName'); } catch (e) { return null; } })();
    const savedVoice = saved ? voices.find(v => v.name === saved) : null;
    indonesianVoice = savedVoice ||
        voices.find(v => v.lang === 'id-ID') ||
        voices.find(isIdVoice) ||
        null;

    // Isi daftar pilihan suara (suara Indonesia ditaruh paling atas)
    const sel = document.getElementById('voice-select');
    if (sel) {
        const sorted = [...voices].sort((a, b) => Number(isIdVoice(b)) - Number(isIdVoice(a)));
        sel.innerHTML = sorted.map(v =>
            `<option value="${v.name}" ${indonesianVoice && v.name === indonesianVoice.name ? 'selected' : ''}>${isIdVoice(v) ? '🇮🇩 ' : ''}${v.name} (${v.lang})</option>`
        ).join('');
    }

    const status = document.getElementById('voice-status');
    if (status) {
        if (indonesianVoice && isIdVoice(indonesianVoice)) {
            status.textContent = 'Suara Indonesia aktif';
            status.className = 'text-[10px] font-semibold text-emerald-400 hidden md:inline';
        } else {
            status.textContent = 'Suara Indonesia tidak ditemukan di perangkat ini';
            status.className = 'text-[10px] font-semibold text-red-400 hidden md:inline';
        }
    }
}

function changeVoice(name) {
    const v = window.speechSynthesis.getVoices().find(x => x.name === name);
    if (!v) return;
    indonesianVoice = v;
    try { localStorage.setItem('voiceName', name); } catch (e) {}
    const status = document.getElementById('voice-status');
    if (status) {
        const ok = isIdVoice(v);
        status.textContent = ok ? 'Suara Indonesia aktif' : 'Suara ini bukan bahasa Indonesia';
        status.className = 'text-[10px] font-semibold hidden md:inline ' + (ok ? 'text-emerald-400' : 'text-red-400');
    }
    playClickSound();
    speakCurrentPage();
}

if ('speechSynthesis' in window) {
    pickIndonesianVoice();
    // Daftar suara dimuat asinkron di Chrome/Edge
    window.speechSynthesis.onvoiceschanged = pickIndonesianVoice;
}

// Teks narasi (bahasa Indonesia)
const narrationTexts = {
    1: "Modul Digital Pembelajaran. Penelitian dan Penulisan Sejarah. Modul ini membahas heuristik, verifikasi, interpretasi, dan historiografi. Silakan tekan tombol lanjut untuk membuka modul.",
    2: "Aktivitas satu. Pemilihan topik dan heuristik, yaitu tahap mencari dan mengumpulkan sumber sejarah. Berdasarkan sifatnya, sumber sejarah dibagi menjadi sumber primer, sumber sekunder, dan sumber tersier. Berdasarkan bentuknya, sumber sejarah dibagi menjadi sumber tertulis, sumber lisan, dan sumber benda.",
    3: "Aktivitas dua. Verifikasi atau kritik sumber terdiri dari kritik internal dan kritik eksternal. Interpretasi adalah penafsiran terhadap data sejarah. Historiografi adalah penulisan sejarah yang disusun secara kritis dan objektif."
};

// Web Speech Synthesis TTS Narration (Bahasa Indonesia)
function speakCurrentPage() {
    if (!isAudioOn || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const text = narrationTexts[currentPage] || "";
    if (text === "") return;

    if (!indonesianVoice) pickIndonesianVoice();

    // Jeda singkat agar cancel() selesai (mencegah suara macet di Chrome)
    // Pecah per kalimat agar suara online Chrome tidak terpotong di tengah
    const sentences = text.match(/[^.!?]+[.!?]*/g) || [text];

    setTimeout(() => {
        sentences.forEach(s => {
            const clean = s.trim();
            if (!clean) return;
            const speech = new SpeechSynthesisUtterance(clean);
            speech.lang = 'id-ID';
            if (indonesianVoice) speech.voice = indonesianVoice;
            speech.rate = 0.95;
            speech.pitch = 1;
            window.speechSynthesis.speak(speech);
        });
    }, 100);
}

function toggleAudio() {
    playClickSound();
    isAudioOn = !isAudioOn;
    const icon = document.getElementById('icon-sound');
    const label = document.getElementById('text-sound');

    if (isAudioOn) {
        icon.className = 'fa-solid fa-volume-high';
        label.innerText = 'Suara: On';
        speakCurrentPage();
    } else {
        window.speechSynthesis.cancel();
        icon.className = 'fa-solid fa-volume-xmark';
        label.innerText = 'Suara: Off';
    }
}

// Page Flip Engine
function updatePages() {
    for (let i = 1; i <= totalPages; i++) {
        const pageEl = document.getElementById(`page-${i}`);
        if (i < currentPage) {
            pageEl.classList.add('flipped');
        } else {
            pageEl.classList.remove('flipped');
        }
    }

    // Update UI Button states & indicators
    document.getElementById('current-page-num').innerText = currentPage;
    document.getElementById('btn-prev').disabled = (currentPage === 1);
    document.getElementById('btn-next').disabled = (currentPage === totalPages);

    speakCurrentPage();
}

function nextPage() {
    if (currentPage < totalPages) {
        playFlipSound();
        currentPage++;
        updatePages();
    }
}

function prevPage() {
    if (currentPage > 1) {
        playFlipSound();
        currentPage--;
        updatePages();
    }
}

function goToPage(pageNum) {
    playFlipSound();
    currentPage = pageNum;
    updatePages();
}

// ====== SOAL LATIHAN (QUIZIZZ) ======
// GURU: isi salah satu / kedua pengaturan di bawah ini.
// 1) Tautan soal Quizizz (salin dari tombol "Bagikan" di Quizizz), contoh: "https://quizizz.com/join/quiz/XXXXXXXX/start"
const QUIZIZZ_URL = "";
// 2) Alamat halaman gabung untuk memasukkan kode game
const QUIZIZZ_JOIN_URL = "https://quizizz.com/join";

function openQuizModal() {
    playClickSound();
    const modal = document.getElementById('quiz-modal');
    const direct = document.getElementById('quiz-direct');
    const link = document.getElementById('quiz-link');

    if (QUIZIZZ_URL) {
        link.href = QUIZIZZ_URL;
        direct.classList.remove('hidden');
    } else {
        // Tautan belum diisi guru: sembunyikan tombol langsung, tampilkan input kode saja
        direct.classList.add('hidden');
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.speechSynthesis) window.speechSynthesis.cancel();
}

function closeQuizModal() {
    playClickSound();
    const modal = document.getElementById('quiz-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function joinWithCode() {
    const code = document.getElementById('quiz-code-input').value.replace(/\s+/g, '');
    playClickSound();
    const url = code ? `${QUIZIZZ_JOIN_URL}?gc=${encodeURIComponent(code)}` : QUIZIZZ_JOIN_URL;
    window.open(url, '_blank', 'noopener');
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeQuizModal();
});

// Zoom Controls
function zoomBook(delta) {
    playClickSound();
    zoomLevel += delta;
    if (zoomLevel < 0.7) zoomLevel = 0.7;
    if (zoomLevel > 1.5) zoomLevel = 1.5;
    applyZoom();
}

function resetZoom() {
    playClickSound();
    zoomLevel = 1.0;
    applyZoom();
}

function applyZoom() {
    const book = document.getElementById('flipbook');
    book.style.transform = `scale(${zoomLevel})`;
    document.getElementById('zoom-value').innerText = `${Math.round(zoomLevel * 100)}%`;
}

// Fullscreen Toggle
function toggleFullscreen() {
    playClickSound();
    const icon = document.getElementById('icon-fullscreen');
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.log(`Error attempting to enable fullscreen: ${err.message}`);
        });
        icon.className = 'fa-solid fa-compress';
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
            icon.className = 'fa-solid fa-expand';
        }
    }
}

// Kaca Pembesar (Magnifier Overlay)
function toggleMagnifier() {
    playClickSound();
    isMagnifierActive = !isMagnifierActive;
    const btn = document.getElementById('btn-magnifier');
    const lens = document.getElementById('magnifier-lens');

    if (isMagnifierActive) {
        btn.classList.add('ring-2', 'ring-cyan-400', 'bg-slate-700');
        document.addEventListener('mousemove', moveMagnifier);
    } else {
        btn.classList.remove('ring-2', 'ring-cyan-400', 'bg-slate-700');
        document.removeEventListener('mousemove', moveMagnifier);
        lens.style.display = 'none';
    }
}

function moveMagnifier(e) {
    if (!isMagnifierActive) return;
    const lens = document.getElementById('magnifier-lens');
    lens.style.display = 'block';

    const radius = 90;
    lens.style.left = (e.pageX - radius) + 'px';
    lens.style.top = (e.pageY - radius) + 'px';
}

// Event Listeners for Page Click Flipping
document.addEventListener('DOMContentLoaded', () => {
    for (let i = 1; i <= totalPages; i++) {
        const pageEl = document.getElementById(`page-${i}`);
        pageEl.addEventListener('click', (e) => {
            // Prevent flipping when clicking internal links or buttons
            if (e.target.closest('a') || e.target.closest('button')) return;

            if (i === currentPage) {
                nextPage();
            } else if (i === currentPage - 1) {
                prevPage();
            }
        });
    }
    updatePages();
});

// Menyimpan daftar lagu yang dipilih pengguna
let selectedTracks = [];

// Fungsi mengubah milidetik ke format MM:SS
function formatDuration(ms) {
    if (!ms) return "0:00";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

// Fungsi mencari lagu menggunakan iTunes Search API
async function searchSongs(query) {
    const resultsEl = document.getElementById('search-results');
    if (!query.trim()) {
        resultsEl.innerHTML = '';
        return;
    }

    resultsEl.innerHTML = '<div style="padding:8px; color:#666; font-size:12px;">Mencari lagu...</div>';

    try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=6`;
        const response = await fetch(url);
        const data = await response.json();

        resultsEl.innerHTML = '';

        if (data.results.length === 0) {
            resultsEl.innerHTML = '<div style="padding:8px; color:#666; font-size:12px;">Lagu tidak ditemukan.</div>';
            return;
        }

        data.results.forEach(item => {
            const div = document.createElement('div');
            div.className = 'result-item';
            div.innerHTML = `
        <div class="result-info">
          <strong>${item.trackName}</strong>
          <span>${item.artistName} (${formatDuration(item.trackTimeMillis)})</span>
        </div>
        <button class="btn-add">+ Tambah</button>
      `;

            // Tambahkan lagu ke struk saat tombol "+ Tambah" diklik
            div.querySelector('.btn-add').addEventListener('click', () => {
                addTrack({
                    id: item.trackId,
                    name: item.trackName,
                    artist: item.artistName,
                    duration_ms: item.trackTimeMillis
                });
            });

            resultsEl.appendChild(div);
        });
    } catch (error) {
        resultsEl.innerHTML = '<div style="padding:8px; color:red; font-size:12px;">Gagal mengambil data API.</div>';
    }
}

// Menambah lagu ke daftar struk (anti-duplikat & maksimal 10 lagu)
function addTrack(track) {
    // Cek apakah lagu sudah ada di dalam selectedTracks
    const isDuplicate = selectedTracks.some(
        (existing) => existing.id === track.id || (existing.name === track.name && existing.artist === track.artist)
    );

    if (isDuplicate) {
        alert("Lagu telah ditambahkan!");
        return;
    }

    if (selectedTracks.length >= 10) {
        alert("Maksimal hanya 10 lagu yang bisa dimasukkan ke dalam struk!");
        return;
    }

    selectedTracks.push(track);
    renderReceipt();
}
// Menghapus lagu tertentu dari daftar struk
function removeTrack(index) {
    selectedTracks.splice(index, 1);
    renderReceipt();
}

// Merender ulang tampilan struk
function renderReceipt() {
    const trackListEl = document.getElementById('track-list');
    const totalCountEl = document.getElementById('total-count');
    const totalTimeEl = document.getElementById('total-time');

    trackListEl.innerHTML = '';
    let totalDurationMs = 0;

    if (selectedTracks.length === 0) {
        trackListEl.innerHTML = `
      <tr>
        <td colspan="4" class="center" style="padding: 10px 0; color: #666;">
          Belum ada lagu dipilih
        </td>
      </tr>
    `;
    } else {
        selectedTracks.forEach((track, index) => {
            totalDurationMs += track.duration_ms;
            const itemNumber = String(index + 1).padStart(2, '0');

            const row = document.createElement('tr');
            row.innerHTML = `
        <td class="qty">${itemNumber}</td>
        <td class="item">${track.name} - ${track.artist}</td>
        <td class="dur">${formatDuration(track.duration_ms)}</td>
        <td class="action no-print">
          <button class="btn-remove" title="Hapus" onclick="removeTrack(${index})">×</button>
        </td>
      `;
            trackListEl.appendChild(row);
        });
    }

    totalCountEl.innerText = selectedTracks.length;
    totalTimeEl.innerText = formatDuration(totalDurationMs);
}

// Inisialisasi event listener saat halaman dimuat
document.addEventListener('DOMContentLoaded', () => {
    // Set tanggal hari ini
    document.getElementById('date').innerText = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).toUpperCase();

    renderReceipt();

    const searchInput = document.getElementById('search-input');
    const btnSearch = document.getElementById('btn-search');

    // Pencarian otomatis dengan jeda ketik (debounce 400ms)
    let typingTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => {
            searchSongs(searchInput.value);
        }, 400);
    });

    // Pencarian saat tombol Cari diklik atau tekan Enter
    btnSearch.addEventListener('click', () => searchSongs(searchInput.value));
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchSongs(searchInput.value);
    });

    // Tombol kosongkan daftar
    document.getElementById('btn-clear').addEventListener('click', () => {
        selectedTracks = [];
        renderReceipt();
    });

    // Tombol Simpan PNG (Ikon saja)
    const btnDownload = document.getElementById('btn-download');
    if (btnDownload) {
        btnDownload.addEventListener('click', () => {
            const receiptEl = document.getElementById('receipt') || document.querySelector('.receipt');
            
            if (!receiptEl) {
                alert("Elemen struk tidak ditemukan!");
                return;
            }

            // Sembunyikan sementara tombol hapus (×) agar tidak ikut terfoto
            const noPrintElements = receiptEl.querySelectorAll('.no-print');
            noPrintElements.forEach(el => el.style.display = 'none');

            // Nonaktifkan tombol sementara tanpa menghapus ikon SVG
            btnDownload.disabled = true;

            html2canvas(receiptEl, {
                scale: 3,
                backgroundColor: '#ffffff',
                useCORS: true
            }).then(canvas => {
                noPrintElements.forEach(el => el.style.display = '');
                btnDownload.disabled = false;

                const link = document.createElement('a');
                link.download = `receiptify-${Date.now()}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
            }).catch(err => {
                noPrintElements.forEach(el => el.style.display = '');
                btnDownload.disabled = false;
                alert("Gagal menyimpan gambar struk.");
                console.error(err);
            });
        });
    }

    // Tombol cetak
    document.getElementById('btn-print').addEventListener('click', () => {
        window.print();
    });
});

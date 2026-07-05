document.addEventListener('DOMContentLoaded', () => {
    const recordForm = document.getElementById('record-form');
    const calendarCurrentMonth = document.getElementById('calendar-current-month');
    const calendarDays = document.getElementById('calendar-days');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const selectedDateTitle = document.getElementById('selected-date-title');
    const selectedRecordsList = document.getElementById('selected-records-list');

    // タブ・ビュー要素
    const tabForm = document.getElementById('tab-form');
    const tabCalendar = document.getElementById('tab-calendar');
    const viewForm = document.getElementById('view-form');
    const viewCalendar = document.getElementById('view-calendar');

    // フォーム入力要素
    const inputDate = document.getElementById('input-date');
    const formTitle = document.getElementById('form-title');
    const submitText = document.getElementById('submit-text');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');

    // LocalStorageのキー
    const STORAGE_KEY = 'dayone_choices';

    // データの読み込み
    let records = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // 編集中のレコードID (nullなら新規作成モード)
    let editingRecordId = null;

    // 表示中の月状態 (初期値: 今日)
    let currentYearMonth = new Date();
    // 選択されている日付 (初期値: 今日の日付文字列 'YYYY/MM/DD')
    let selectedDateStr = getFormattedDate(new Date());

    // 初期化表示
    initApp();

    function initApp() {
        setDefaultDate();
        renderCalendar();
        renderSelectedDayRecords(selectedDateStr);
        setupCalendarNav();
        setupTabs();
        setupCancelEdit();
    }

    // 日付フィールドに今日の日付を設定 (YYYY-MM-DD 形式)
    function setDefaultDate() {
        inputDate.value = getISODateString(new Date());
    }

    // フォーム送信時の処理（新規追加・更新兼用）
    recordForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // 入力値の取得
        const selectedDateVal = inputDate.value; // YYYY-MM-DD
        const formattedDate = selectedDateVal.replace(/-/g, '/'); // YYYY/MM/DD に変換

        const title = document.getElementById('input-title').value.trim();
        const reason = document.getElementById('input-reason').value.trim();
        const detail = document.getElementById('input-detail').value.trim();
        const learning = document.getElementById('input-learning').value.trim();

        if (editingRecordId !== null) {
            // 【更新処理】
            const recordIndex = records.findIndex(r => r.id === editingRecordId);
            if (recordIndex !== -1) {
                // 内容を更新（日付も含めて更新）
                records[recordIndex].date = formattedDate;
                records[recordIndex].title = title;
                records[recordIndex].reason = reason;
                records[recordIndex].detail = detail;
                records[recordIndex].learning = learning;
                
                selectedDateStr = formattedDate;
                // カレンダーの月をそのレコードの日付の月に合わせる
                const [y, m] = selectedDateStr.split('/');
                currentYearMonth = new Date(parseInt(y), parseInt(m) - 1, 1);
            }
            disableEditMode();
        } else {
            // 【新規追加処理】
            const newRecord = {
                id: Date.now().toString(),
                date: formattedDate,
                title,
                reason,
                detail,
                learning
            };

            // 最新順に見せるために配列の先頭に追加（ただしカレンダー表示の際は日付でフィルタされます）
            records.unshift(newRecord);
            selectedDateStr = formattedDate;

            // カレンダーの月を保存した日付の月に合わせる
            const [y, m] = selectedDateStr.split('/');
            currentYearMonth = new Date(parseInt(y), parseInt(m) - 1, 1);
        }

        // 保存
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));

        // フォームリセット & 今日日付の再セット
        recordForm.reset();
        setDefaultDate();

        // UIの更新
        renderCalendar();
        renderSelectedDayRecords(selectedDateStr);

        // カレンダービューに遷移
        switchTab(tabCalendar, viewCalendar);
    });

    // 編集キャンセルのセットアップ
    function setupCancelEdit() {
        btnCancelEdit.addEventListener('click', () => {
            disableEditMode();
            recordForm.reset();
            setDefaultDate();
        });
    }

    // 編集モードの有効化
    function enableEditMode(record) {
        editingRecordId = record.id;
        
        // フォームに値をセット
        inputDate.value = record.date.replace(/\//g, '-'); // YYYY-MM-DD に変換してインプットへ
        document.getElementById('input-title').value = record.title;
        document.getElementById('input-reason').value = record.reason;
        document.getElementById('input-detail').value = record.detail;
        document.getElementById('input-learning').value = record.learning;

        // UI表示の切り替え
        formTitle.textContent = '記録を編集';
        submitText.textContent = '変更を保存する';
        btnCancelEdit.style.display = 'block';

        // 記録追加タブに切り替え
        switchTab(tabForm, viewForm);
    }

    // 編集モードの解除
    function disableEditMode() {
        editingRecordId = null;
        formTitle.textContent = '新しい記録を追加';
        submitText.textContent = '記録を保存する';
        btnCancelEdit.style.display = 'none';
    }

    // タブ切り替え制御
    function setupTabs() {
        tabForm.addEventListener('click', () => {
            switchTab(tabForm, viewForm);
        });

        tabCalendar.addEventListener('click', () => {
            if (editingRecordId !== null) {
                disableEditMode();
                recordForm.reset();
                setDefaultDate();
            }
            switchTab(tabCalendar, viewCalendar);
            renderCalendar();
        });
    }

    function switchTab(activeTabBtn, activeViewEl) {
        [tabForm, tabCalendar].forEach(btn => btn.classList.remove('active'));
        [viewForm, viewCalendar].forEach(view => view.classList.remove('active'));

        activeTabBtn.classList.add('active');
        activeViewEl.classList.add('active');
    }

    // カレンダーの月移動ナビゲーション
    function setupCalendarNav() {
        prevMonthBtn.addEventListener('click', () => {
            currentYearMonth.setMonth(currentYearMonth.getMonth() - 1);
            renderCalendar();
        });

        nextMonthBtn.addEventListener('click', () => {
            currentYearMonth.setMonth(currentYearMonth.getMonth() + 1);
            renderCalendar();
        });
    }

    // カレンダーのレンダリング
    function renderCalendar() {
        calendarDays.innerHTML = '';

        const year = currentYearMonth.getFullYear();
        const month = currentYearMonth.getMonth();

        calendarCurrentMonth.textContent = `${year}年${String(month + 1).padStart(2, '0')}月`;

        const firstDayIndex = new Date(year, month, 1).getDay();
        const totalDays = new Date(year, month + 1, 0).getDate();

        const today = new Date();
        const todayStr = getFormattedDate(today);

        for (let i = 0; i < firstDayIndex; i++) {
            const emptyCell = document.createElement('div');
            emptyCell.className = 'calendar-day empty';
            calendarDays.appendChild(emptyCell);
        }

        for (let day = 1; day <= totalDays; day++) {
            const dateCell = document.createElement('div');
            dateCell.className = 'calendar-day';
            dateCell.textContent = day;

            const dateStr = `${year}/${String(month + 1).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
            dateCell.dataset.date = dateStr;

            const dayRecords = records.filter(r => r.date === dateStr);
            if (dayRecords.length > 0) {
                dateCell.classList.add('has-record');
                const dot = document.createElement('span');
                dot.className = 'dot-indicator';
                dateCell.appendChild(dot);
            }

            if (dateStr === todayStr) {
                dateCell.classList.add('today');
            }

            if (dateStr === selectedDateStr) {
                dateCell.classList.add('selected');
            }

            dateCell.addEventListener('click', () => {
                document.querySelectorAll('.calendar-day.selected').forEach(cell => {
                    cell.classList.remove('selected');
                });

                dateCell.classList.add('selected');
                selectedDateStr = dateStr;

                renderSelectedDayRecords(dateStr);
            });

            calendarDays.appendChild(dateCell);
        }
    }

    // 選択された日付の記録を一覧表示する
    function renderSelectedDayRecords(dateString) {
        const [y, m, d] = dateString.split('/');
        selectedDateTitle.textContent = `${y}年${m}月${d}日の記録`;

        const dayRecords = records.filter(r => r.date === dateString);

        selectedRecordsList.innerHTML = '';

        if (dayRecords.length === 0) {
            selectedRecordsList.innerHTML = `
                <div class="empty-state">
                    <p>この日の記録はありません。新しい選択や行動を記録してみましょう！</p>
                </div>
            `;
            return;
        }

        dayRecords.forEach(record => {
            const recordCard = document.createElement('div');
            recordCard.className = 'record-card';
            recordCard.dataset.id = record.id;

            recordCard.innerHTML = `
                <div class="record-header">
                    <div class="record-meta">
                        <h3 class="record-title-text">${escapeHTML(record.title)}</h3>
                    </div>
                    <span class="icon-arrow"></span>
                </div>
                <div class="record-body">
                    <div class="record-body-content">
                        <div class="detail-item">
                            <span class="detail-label">選択した理由</span>
                            <p class="detail-content">${escapeHTML(record.reason)}</p>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">詳細（何をしたか）</span>
                            <p class="detail-content">${escapeHTML(record.detail)}</p>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">学び・気付き</span>
                            <p class="detail-content">${escapeHTML(record.learning)}</p>
                        </div>
                        
                        <div class="record-actions">
                            <button type="button" class="btn-action edit">編集</button>
                            <button type="button" class="btn-action delete">削除</button>
                        </div>
                    </div>
                </div>
            `;

            const header = recordCard.querySelector('.record-header');
            header.addEventListener('click', (e) => {
                if (e.target.classList.contains('btn-action')) return;
                recordCard.classList.toggle('active');
            });

            const editBtn = recordCard.querySelector('.btn-action.edit');
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                enableEditMode(record);
            });

            const deleteBtn = recordCard.querySelector('.btn-action.delete');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('この記録を削除しますか？')) {
                    deleteRecord(record.id);
                }
            });

            selectedRecordsList.appendChild(recordCard);
        });
    }

    // レコード削除処理
    function deleteRecord(id) {
        records = records.filter(r => r.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
        
        renderCalendar();
        renderSelectedDayRecords(selectedDateStr);
    }

    // 表示・保存用の日付フォーマットを取得 (YYYY/MM/DD)
    function getFormattedDate(dateObj) {
        return `${dateObj.getFullYear()}/${String(dateObj.getMonth() + 1).padStart(2, '0')}/${String(dateObj.getDate()).padStart(2, '0')}`;
    }

    // <input type="date"> 用のISO日付文字列を取得 (YYYY-MM-DD)
    function getISODateString(dateObj) {
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // XSS対策のためのエスケープ関数
    function escapeHTML(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
});

/* =============================================
   app.js - VanillaJS Todo 앱 메인 로직
   기능: CRUD / 상태 필터링 / 일간 뷰 / 주간 뷰 / 로컬스토리지
   ============================================= */

// ───────────────────────────────────────────
// 1. 상태(State) 변수
// ───────────────────────────────────────────

// 전체 Todo 배열. 각 항목은 { id, text, completed, date } 형태
let todos = [];

// 현재 선택된 필터 ('all' | 'active' | 'completed')
let currentFilter = 'all';

// 현재 선택된 날짜 (문자열, "YYYY-MM-DD" 형식)
let selectedDate = getTodayString();

// 주간 뷰의 기준 날짜 (이 날짜가 속한 주를 표시)
let weekBaseDate = getTodayString();


// ───────────────────────────────────────────
// 2. 날짜 유틸 함수
// ───────────────────────────────────────────

/** 오늘 날짜를 "YYYY-MM-DD" 문자열로 반환 (로컬 시간 기준) */
function getTodayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** "YYYY-MM-DD" 문자열을 "2026년 6월 3일 (화)" 형식으로 변환 */
function formatDateLabel(dateStr) {
  const date = new Date(dateStr + 'T00:00:00'); // 로컬 시간 기준으로 파싱
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dayOfWeek = days[date.getDay()];
  return `${year}년 ${month}월 ${day}일 (${dayOfWeek})`;
}

/**
 * dateStr이 속한 주의 월~일 날짜 배열 반환 (로컬 시간 기준)
 * @param {string} dateStr - "YYYY-MM-DD"
 * @returns {string[]} - 7개의 "YYYY-MM-DD" 문자열 배열 (월~일)
 */
function getWeekDates(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  const dayOfWeek = date.getDay(); // 0=일, 1=월, ..., 6=토
  // 월요일을 기준으로 시작일 계산
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);

  const week = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    week.push(`${year}-${month}-${day}`);
  }
  return week;
}

/** 날짜 문자열에서 N일 전/후 날짜를 "YYYY-MM-DD"로 반환 (로컬 시간 기준) */
function shiftDate(dateStr, delta) {
  const date = new Date(dateStr + 'T00:00:00');
  date.setDate(date.getDate() + delta);
  // toISOString()은 UTC 기준이라 한국(UTC+9)에서 날짜가 하루 밀릴 수 있어서
  // 로컬 날짜를 직접 포맷팅해서 반환
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}


// ───────────────────────────────────────────
// 3. 로컬스토리지 연동
// ───────────────────────────────────────────

/** todos 배열을 로컬스토리지에 저장 */
function saveTodos() {
  localStorage.setItem('todos', JSON.stringify(todos));
}

/** 로컬스토리지에서 todos 배열을 불러오기 */
function loadTodos() {
  const stored = localStorage.getItem('todos');
  todos = stored ? JSON.parse(stored) : [];
}


// ───────────────────────────────────────────
// 4. DOM 요소 참조
// ───────────────────────────────────────────

const weekDaysEl = document.getElementById('weekDays');
const prevWeekBtn = document.getElementById('prevWeekBtn');
const nextWeekBtn = document.getElementById('nextWeekBtn');
const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const errorMsg = document.getElementById('errorMsg');
const emptyMsg = document.getElementById('emptyMsg');
const currentDateDisplay = document.getElementById('currentDateDisplay');
const prevDateBtn = document.getElementById('prevDateBtn');
const nextDateBtn = document.getElementById('nextDateBtn');
const tabBtns = document.querySelectorAll('.tab-btn');


// ───────────────────────────────────────────
// 5. 렌더링 함수
// ───────────────────────────────────────────

/** 날짜 표시 업데이트 */
function renderDate() {
  currentDateDisplay.textContent = formatDateLabel(selectedDate);
}

/**
 * 주간 뷰 렌더링
 * - weekBaseDate 기준 주의 월~일을 셀로 표시
 * - 각 셀에 해당 날짜의 Todo 개수 표시
 * - 오늘 / 선택된 날짜 시각적 구분
 */
function renderWeekView() {
  const weekDates = getWeekDates(weekBaseDate);
  const today = getTodayString();
  const dayNames = ['월', '화', '수', '목', '금', '토', '일'];

  weekDaysEl.innerHTML = '';

  weekDates.forEach((dateStr, index) => {
    // 해당 날짜의 Todo 개수 계산
    const count = todos.filter((t) => t.date === dateStr).length;

    const cell = document.createElement('div');
    cell.className = 'week-day-cell';
    if (dateStr === today) cell.classList.add('today');
    if (dateStr === selectedDate) cell.classList.add('selected');

    // 요일 이름
    const nameEl = document.createElement('span');
    nameEl.className = 'week-day-name';
    nameEl.textContent = dayNames[index];

    // 날짜 숫자 (일)
    const numEl = document.createElement('span');
    numEl.className = 'week-day-num';
    numEl.textContent = parseInt(dateStr.split('-')[2]); // "2026-06-03" → 3

    // Todo 개수
    const countEl = document.createElement('span');
    countEl.className = 'week-day-count';
    countEl.textContent = count > 0 ? `${count}개` : '';

    cell.appendChild(nameEl);
    cell.appendChild(numEl);
    cell.appendChild(countEl);

    // 날짜 셀 클릭 → 해당 날짜로 이동
    cell.addEventListener('click', () => {
      selectedDate = dateStr;
      renderDate();
      renderWeekView();
      renderTodos();
    });

    weekDaysEl.appendChild(cell);
  });
}

/**
 * 현재 필터 + 선택 날짜에 맞게 Todo 목록을 화면에 그림
 */
function renderTodos() {
  // 선택된 날짜의 Todo만 추출
  const todosForDate = todos.filter((todo) => todo.date === selectedDate);

  // 필터 적용
  const filteredTodos = todosForDate.filter((todo) => {
    if (currentFilter === 'active') return !todo.completed;
    if (currentFilter === 'completed') return todo.completed;
    return true; // 'all'
  });

  // Todo 개수가 바뀔 수 있으니 주간 뷰도 함께 업데이트
  renderWeekView();

  // 목록 초기화
  todoList.innerHTML = '';

  // 빈 상태 메시지 처리
  if (filteredTodos.length === 0) {
    emptyMsg.classList.remove('hidden');
  } else {
    emptyMsg.classList.add('hidden');
  }

  // Todo 항목 생성
  filteredTodos.forEach((todo) => {
    const li = createTodoElement(todo);
    todoList.appendChild(li);
  });
}

/**
 * Todo 객체를 받아 <li> DOM 요소를 생성해 반환
 * @param {Object} todo - { id, text, completed, date }
 */
function createTodoElement(todo) {
  const li = document.createElement('li');
  li.className = `todo-item${todo.completed ? ' completed' : ''}`;
  li.dataset.id = todo.id;

  // 완료 체크박스
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'complete-checkbox';
  checkbox.checked = todo.completed;
  checkbox.addEventListener('change', () => toggleComplete(todo.id));

  // Todo 텍스트
  const span = document.createElement('span');
  span.className = 'todo-text';
  span.textContent = todo.text;

  // 버튼 그룹
  const btnGroup = document.createElement('div');
  btnGroup.className = 'btn-group';

  // 수정 버튼
  const editBtn = document.createElement('button');
  editBtn.className = 'edit-btn';
  editBtn.textContent = '수정';
  editBtn.addEventListener('click', () => enterEditMode(todo.id, li, span, btnGroup));

  // 삭제 버튼
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'delete-btn';
  deleteBtn.textContent = '삭제';
  deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

  btnGroup.appendChild(editBtn);
  btnGroup.appendChild(deleteBtn);

  li.appendChild(checkbox);
  li.appendChild(span);
  li.appendChild(btnGroup);

  return li;
}

/**
 * 수정 모드 진입: 텍스트를 input으로 교체하고 저장 버튼 표시
 * @param {string} id - Todo ID
 * @param {HTMLElement} li - 해당 <li> 요소
 * @param {HTMLElement} span - 텍스트 <span> 요소
 * @param {HTMLElement} btnGroup - 버튼 그룹 요소
 */
function enterEditMode(id, li, span, btnGroup) {
  // 기존 텍스트를 input으로 교체
  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'edit-input';
  editInput.value = span.textContent;

  li.replaceChild(editInput, span);

  // 수정/삭제 버튼을 저장 버튼으로 교체
  btnGroup.innerHTML = '';

  const saveBtn = document.createElement('button');
  saveBtn.className = 'save-btn';
  saveBtn.textContent = '저장';
  saveBtn.addEventListener('click', () => saveEdit(id, editInput.value));

  // 엔터 키로도 저장 가능
  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveEdit(id, editInput.value);
  });

  btnGroup.appendChild(saveBtn);
  editInput.focus();
}


// ───────────────────────────────────────────
// 6. Todo CRUD 함수
// ───────────────────────────────────────────

/**
 * 새 Todo 추가
 * - 입력값이 비어있으면 에러 메시지를 표시하고 추가하지 않음
 */
function addTodo() {
  const text = todoInput.value.trim();

  // 빈 입력값 검증
  if (!text) {
    errorMsg.classList.remove('hidden');
    todoInput.focus();
    return;
  }

  // 에러 메시지 숨김
  errorMsg.classList.add('hidden');

  // 새 Todo 객체 생성
  const newTodo = {
    id: Date.now().toString(), // 고유 ID (타임스탬프)
    text: text,
    completed: false,
    date: selectedDate, // 현재 선택된 날짜 저장
  };

  todos.push(newTodo);
  saveTodos();     // 로컬스토리지에 저장
  todoInput.value = '';
  renderTodos();
}

/**
 * Todo 완료 상태 토글
 * @param {string} id - Todo ID
 */
function toggleComplete(id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveTodos();
  renderTodos();
}

/**
 * Todo 수정 내용 저장
 * @param {string} id - Todo ID
 * @param {string} newText - 수정된 텍스트
 */
function saveEdit(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) return; // 빈 값이면 저장하지 않음

  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, text: trimmed } : todo
  );
  saveTodos();
  renderTodos();
}

/**
 * Todo 삭제
 * @param {string} id - Todo ID
 */
function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  renderTodos();
}


// ───────────────────────────────────────────
// 7. 이벤트 리스너 등록
// ───────────────────────────────────────────

// 추가 버튼 클릭
addBtn.addEventListener('click', addTodo);

// 입력창에서 엔터 키 누를 때 추가
todoInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTodo();
});

// 입력창에 타이핑하면 에러 메시지 숨김
todoInput.addEventListener('input', () => {
  if (todoInput.value.trim()) {
    errorMsg.classList.add('hidden');
  }
});

// 이전/다음 주 버튼
prevWeekBtn.addEventListener('click', () => {
  weekBaseDate = shiftDate(weekBaseDate, -7);
  renderWeekView();
});

nextWeekBtn.addEventListener('click', () => {
  weekBaseDate = shiftDate(weekBaseDate, +7);
  renderWeekView();
});

// 날짜 이전/다음 버튼
prevDateBtn.addEventListener('click', () => {
  selectedDate = shiftDate(selectedDate, -1);
  renderDate();
  renderTodos();
});

nextDateBtn.addEventListener('click', () => {
  selectedDate = shiftDate(selectedDate, +1);
  renderDate();
  renderTodos();
});

// 필터 탭 전환
tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    // 기존 active 제거 후 클릭된 탭에 active 추가
    tabBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    currentFilter = btn.dataset.filter;
    renderTodos();
  });
});


// ───────────────────────────────────────────
// 8. 앱 초기화
// ───────────────────────────────────────────

function init() {
  loadTodos();       // 로컬스토리지에서 데이터 불러오기
  renderDate();      // 일간 뷰 날짜 표시
  renderWeekView();  // 주간 뷰 렌더링
  renderTodos();     // Todo 목록 렌더링
}

// 페이지 로드 시 초기화 실행
init();

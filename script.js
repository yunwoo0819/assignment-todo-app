document.addEventListener('DOMContentLoaded', () => {
  // ==================== DOM Elements ====================
  // 인증 관련
  const authSection = document.getElementById('auth-section');
  const appSection = document.getElementById('app-section');
  const authTabs = document.querySelectorAll('.auth-tab');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const loginError = document.getElementById('login-error');
  const signupError = document.getElementById('signup-error');
  
  // 앱 관련
  const userDisplayName = document.getElementById('user-display-name');
  const logoutBtn = document.getElementById('logout-btn');
  const assignmentForm = document.getElementById('assignment-form');
  const formAlert = document.getElementById('form-alert');
  const formAlertText = document.getElementById('form-alert-text');
  
  // 입력 필드들
  const taskTitleInput = document.getElementById('task-title');
  const taskSubjectInput = document.getElementById('task-subject');
  const taskDeadlineInput = document.getElementById('task-deadline');
  const taskMemoInput = document.getElementById('task-memo');
  
  // 통계
  const statTotal = document.getElementById('stat-total');
  const statPending = document.getElementById('stat-pending');
  const statCompleted = document.getElementById('stat-completed');
  const statUrgent = document.getElementById('stat-urgent');
  
  // 필터 및 정렬
  const filterBtns = document.querySelectorAll('.filter-btn');
  const sortSelect = document.getElementById('sort-select');
  const assignmentList = document.getElementById('assignment-list');
  const emptyState = document.getElementById('empty-state');

  // ==================== State ====================
  let currentUser = null;
  let assignments = [];
  let currentFilter = 'all'; // all, pending, completed
  let currentSort = 'deadline'; // deadline, created

  // ==================== 1. 인증 로직 (Authentication) ====================
  
  // 로컬스토리지에서 유저 데이터 가져오기
  const getUsers = () => {
    const users = localStorage.getItem('users');
    return users ? JSON.parse(users) : [];
  };

  // 탭 전환 핸들러
  authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      authTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      const tabTarget = tab.dataset.tab;
      if (tabTarget === 'login') {
        loginForm.classList.add('active');
        signupForm.classList.remove('active');
        loginError.textContent = '';
      } else {
        loginForm.classList.remove('active');
        signupForm.classList.add('active');
        signupError.textContent = '';
      }
    });
  });

  // 회원가입
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    signupError.textContent = '';

    const name = document.getElementById('signup-name').value.trim();
    const username = document.getElementById('signup-username').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;

    if (!name || !username || !password || !confirmPassword) {
      signupError.textContent = '모든 필드를 입력해 주세요.';
      return;
    }

    if (password !== confirmPassword) {
      signupError.textContent = '비밀번호가 일치하지 않습니다.';
      return;
    }

    const users = getUsers();
    const isExist = users.some(user => user.username === username);
    if (isExist) {
      signupError.textContent = '이미 사용 중인 학번/아이디입니다.';
      return;
    }

    // 신규 유저 등록
    users.push({ name, username, password });
    localStorage.setItem('users', JSON.stringify(users));

    alert('회원가입이 완료되었습니다! 로그인해 주세요.');
    signupForm.reset();
    
    // 로그인 탭으로 강제 이동
    const loginTab = Array.from(authTabs).find(t => t.dataset.tab === 'login');
    if (loginTab) loginTab.click();
  });

  // 로그인
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginError.textContent = '';

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    const users = getUsers();
    const user = users.find(u => u.username === username && u.password === password);

    if (!user) {
      loginError.textContent = '아이디 또는 비밀번호가 잘못되었습니다.';
      return;
    }

    // 세션 활성화
    currentUser = { username: user.username, name: user.name };
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    // 폼 초기화 후 메인 화면 진입
    loginForm.reset();
    enterApp();
  });

  // 로그아웃
  logoutBtn.addEventListener('click', () => {
    if (confirm('로그아웃 하시겠습니까?')) {
      localStorage.removeItem('currentUser');
      currentUser = null;
      assignments = [];
      exitApp();
    }
  });

  // 로그인 세션 체크
  const checkSession = () => {
    const session = localStorage.getItem('currentUser');
    if (session) {
      currentUser = JSON.parse(session);
      enterApp();
    } else {
      exitApp();
    }
  };

  // 앱 화면 진입
  const enterApp = () => {
    userDisplayName.textContent = currentUser.name;
    authSection.classList.add('hidden');
    appSection.classList.remove('hidden');
    
    // 마감일 기본값 설정 (오늘로 세팅)
    const today = new Date().toISOString().split('T')[0];
    taskDeadlineInput.value = today;

    loadAssignments();
  };

  // 앱 화면 퇴장
  const exitApp = () => {
    appSection.classList.add('hidden');
    authSection.classList.remove('hidden');
  };

  // ==================== 2. 과제 CRUD 로직 (Assignment Logic) ====================

  // 사용자별 과제 데이터 로드
  const loadAssignments = () => {
    const data = localStorage.getItem(`assignments_${currentUser.username}`);
    assignments = data ? JSON.parse(data) : [];
    renderDashboard();
    renderAssignments();
  };

  // 사용자별 과제 데이터 저장
  const saveAssignments = () => {
    localStorage.setItem(`assignments_${currentUser.username}`, JSON.stringify(assignments));
    renderDashboard();
    renderAssignments();
  };

  // 과제 추가 등록
  assignmentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    formAlert.classList.add('hidden');

    const title = taskTitleInput.value.trim();
    const subject = taskSubjectInput.value.trim() || '일반';
    const deadline = taskDeadlineInput.value;
    const memo = taskMemoInput.value.trim();

    // 유효성 검사 (과제 제목 필수)
    if (!title) {
      showFormAlert('과제 제목을 입력해 주세요.');
      return;
    }

    if (!deadline) {
      showFormAlert('마감일을 설정해 주세요.');
      return;
    }

    const newAssignment = {
      id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      title,
      subject,
      deadline,
      memo,
      completed: false,
      createdAt: new Date().toISOString()
    };

    assignments.push(newAssignment);
    saveAssignments();

    // 입력 폼 초기화
    taskTitleInput.value = '';
    taskSubjectInput.value = '';
    taskMemoInput.value = '';
    const today = new Date().toISOString().split('T')[0];
    taskDeadlineInput.value = today;
  });

  // 유효성 경고창 표시
  const showFormAlert = (msg) => {
    formAlertText.textContent = msg;
    formAlert.classList.remove('hidden');
    // 흔들림 애니메이션 효과 재트리거
    formAlert.style.animation = 'none';
    formAlert.offsetHeight; // Reflow 트리거
    formAlert.style.animation = 'shake 0.3s ease';
  };

  // 과제 완료 처리 토글
  window.toggleComplete = (id) => {
    assignments = assignments.map(task => {
      if (task.id === id) {
        return { ...task, completed: !task.completed };
      }
      return task;
    });
    saveAssignments();
  };

  // 과제 삭제
  window.deleteAssignment = (id) => {
    if (confirm('정말로 이 과제를 삭제하시겠습니까?')) {
      assignments = assignments.filter(task => task.id !== id);
      saveAssignments();
    }
  };

  // ==================== 3. 헬퍼 함수 (D-Day & 통계) ====================

  // 디데이 계산기
  // return: { text: "D-Day/D-N/기한만료", days: 일수, statusClass: css클래스명 }
  const calculateDday = (deadlineStr) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // 시간 단위를 자정으로 통일하여 일 단위만 비교
    
    const deadline = new Date(deadlineStr);
    deadline.setHours(0, 0, 0, 0);

    const diffTime = deadline - today;
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return { text: 'D-Day', days: 0, statusClass: 'dday-urgent', urgent: true };
    } else if (diffDays > 0) {
      const urgent = diffDays <= 3; // 3일 이내는 마감 임박
      return { 
        text: `D-${diffDays}`, 
        days: diffDays, 
        statusClass: urgent ? 'dday-urgent' : 'dday-normal',
        urgent
      };
    } else {
      return { text: '기한 만료', days: diffDays, statusClass: 'dday-over', urgent: false };
    }
  };

  // 대시보드 통계 업데이트
  const renderDashboard = () => {
    const total = assignments.length;
    const completed = assignments.filter(t => t.completed).length;
    const pending = total - completed;
    
    // 마감 임박 카운트 (미완료 과제 중 D-Day ~ D-3 이내 대상)
    const urgent = assignments.filter(t => {
      if (t.completed) return false;
      const dday = calculateDday(t.deadline);
      return dday.urgent;
    }).length;

    statTotal.textContent = total;
    statPending.textContent = pending;
    statCompleted.textContent = completed;
    statUrgent.textContent = urgent;
  };

  // ==================== 4. 정렬, 필터 및 렌더링 ====================

  // 필터 버튼 클릭 리스너
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderAssignments();
    });
  });

  // 정렬 셀렉트 변경 리스너
  sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderAssignments();
  });

  // 과제 리스트 UI 렌더링
  const renderAssignments = () => {
    // 1. 필터링
    let filtered = assignments.filter(task => {
      if (currentFilter === 'pending') return !task.completed;
      if (currentFilter === 'completed') return task.completed;
      return true;
    });

    // 2. 정렬
    filtered.sort((a, b) => {
      if (currentSort === 'deadline') {
        // 마감일 가까운 순 (마감일 오름차순)
        return new Date(a.deadline) - new Date(b.deadline);
      } else {
        // 최근 등록 순 (등록일 내림차순)
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

    // 3. 렌더링 처리
    assignmentList.innerHTML = '';
    
    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }
    
    emptyState.classList.add('hidden');

    filtered.forEach(task => {
      const dday = calculateDday(task.deadline);
      
      // 카드 보더 레벨 지정 (완료된건 일반, 남은 기한에 따라 결정)
      let borderClass = 'due-normal';
      if (!task.completed) {
        if (dday.days < 0) {
          borderClass = 'due-over'; // 기한 만료
        } else if (dday.urgent) {
          borderClass = 'due-urgent'; // 3일 이내
        } else if (dday.days <= 7) {
          borderClass = 'due-warning'; // 일주일 이내
        }
      }

      const card = document.createElement('div');
      card.className = `assignment-card ${borderClass} ${task.completed ? 'completed' : ''}`;
      
      card.innerHTML = `
        <div class="card-header">
          <span class="subject-badge" title="${escapeHtml(task.subject)}">${escapeHtml(task.subject)}</span>
          <span class="dday-badge ${dday.statusClass}">${dday.text}</span>
        </div>
        
        <div class="card-title-group">
          <h4 class="card-title">${escapeHtml(task.title)}</h4>
          <div class="card-deadline-text">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>마감일: ${task.deadline}</span>
          </div>
        </div>

        ${task.memo ? `<div class="card-memo">${escapeHtml(task.memo)}</div>` : ''}

        <div class="card-actions">
          <label class="chk-container">
            완료
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleComplete('${task.id}')">
            <span class="checkmark"></span>
          </label>
          <button class="btn-delete" onclick="deleteAssignment('${task.id}')" title="과제 삭제">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="18" height="18">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      `;
      
      assignmentList.appendChild(card);
    });
  };

  // HTML Escape (XSS 방지)
  const escapeHtml = (unsafe) => {
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  // ==================== 5. 앱 초기 동작 수행 ====================
  checkSession();
});

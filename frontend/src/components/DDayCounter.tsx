import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getExamIcon } from '../utils/examIcon';
import './DDayCounter.css';

interface ExamTarget {
  id: string;
  name: string;
  date: string;
}

const STORAGE_KEY = 'ai-study-planner:exam-targets';
const LEGACY_STORAGE_KEY = 'ai-study-planner:exam-target';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `exam-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDefaultDateInput(daysFromToday = 30): string {
  const target = new Date();
  target.setDate(target.getDate() + daysFromToday);
  return formatDateInput(target);
}

function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

function getDefaultExams(): ExamTarget[] {
  return [
    {
      id: createId(),
      name: '중간고사',
      date: getDefaultDateInput(30),
    },
  ];
}

function loadExams(): ExamTarget[] {
  try {
    const rawList = localStorage.getItem(STORAGE_KEY);
    if (rawList) {
      const parsed = JSON.parse(rawList) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is ExamTarget =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as ExamTarget).id === 'string' &&
            typeof (item as ExamTarget).name === 'string' &&
            (item as ExamTarget).name.trim().length > 0 &&
            typeof (item as ExamTarget).date === 'string' &&
            isValidDateString((item as ExamTarget).date),
        );
      }
    }

    // 기존 단일 시험 저장값이 있으면 목록 형태로 마이그레이션
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<ExamTarget>;
      if (
        typeof legacy.name === 'string' &&
        legacy.name.trim() &&
        typeof legacy.date === 'string' &&
        isValidDateString(legacy.date)
      ) {
        return [
          {
            id: createId(),
            name: legacy.name.trim(),
            date: legacy.date,
          },
        ];
      }
    }
  } catch {
    // 저장된 값이 손상되었거나 localStorage를 사용할 수 없는 경우 기본값 사용
  }
  return getDefaultExams();
}

function saveExams(exams: ExamTarget[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
  } catch {
    // 저장 실패 시에도 현재 화면 상태는 유지
  }
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

function formatKoreanDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  const weekday = WEEKDAYS[date.getDay()];
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${weekday})`;
}

interface ExamMeta {
  exam: ExamTarget;
  examStart: number;
  diffDays: number;
  statusClass: string;
  chipLabel: string;
  badgeText: string;
  badgeEmoji: string | null;
  encouragement: string;
}

function computeExamMeta(exam: ExamTarget, todayStart: number): ExamMeta {
  const examStart = parseLocalDate(exam.date).getTime();
  const diffDays = Math.round((examStart - todayStart) / 86_400_000);

  if (diffDays === 0) {
    return {
      exam,
      examStart,
      diffDays,
      statusClass: 'status-today',
      chipLabel: '결전의 날',
      badgeText: 'D-Day',
      badgeEmoji: '🔥',
      encouragement: '지금까지 준비한 만큼 충분히 잘할 수 있어요. 화이팅!',
    };
  }
  if (diffDays < 0) {
    return {
      exam,
      examStart,
      diffDays,
      statusClass: 'status-passed',
      chipLabel: '✅ 시험 종료',
      badgeText: `D+${Math.abs(diffDays)}`,
      badgeEmoji: null,
      encouragement: '정말 수고하셨어요! 다음 목표 시험을 준비해 보세요.',
    };
  }
  if (diffDays <= 7) {
    return {
      exam,
      examStart,
      diffDays,
      statusClass: 'status-soon',
      chipLabel: '⚡ 막바지 스퍼트',
      badgeText: `D-${diffDays}`,
      badgeEmoji: null,
      encouragement: '핵심 정리와 컨디션 관리에 집중할 시간이에요.',
    };
  }
  return {
    exam,
    examStart,
    diffDays,
    statusClass: 'status-calm',
    chipLabel: '📅 시험 카운트다운',
    badgeText: `D-${diffDays}`,
    badgeEmoji: null,
    encouragement: '오늘의 작은 공부가 합격을 만듭니다.',
  };
}

export default function DDayCounter() {
  const [exams, setExams] = useState<ExamTarget[]>(() => loadExams());
  const [nameInput, setNameInput] = useState('');
  const [dateInput, setDateInput] = useState(() => getDefaultDateInput(14));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const current = new Date(now);
  const todayStart = new Date(
    current.getFullYear(),
    current.getMonth(),
    current.getDate(),
  ).getTime();

  const sortedExams = exams
    .map((exam) => computeExamMeta(exam, todayStart))
    .sort((a, b) => {
      const aUpcoming = a.diffDays >= 0;
      const bUpcoming = b.diffDays >= 0;
      if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
      // 예정된 시험은 가까운 순, 지난 시험은 최근에 지난 순
      if (aUpcoming) return a.diffDays - b.diffDays;
      return b.diffDays - a.diffDays;
    });

  const nextUpcomingId = sortedExams.find((item) => item.diffDays > 0)?.exam.id ?? null;
  const editingExam = editingId ? exams.find((item) => item.id === editingId) ?? null : null;
  const previewIcon = nameInput.trim() ? getExamIcon(nameInput) : null;

  function resetForm() {
    setEditingId(null);
    setNameInput('');
    setDateInput(getDefaultDateInput(14));
    setFormError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setFormError('시험 이름을 입력해 주세요.');
      nameInputRef.current?.focus();
      return;
    }
    if (!isValidDateString(dateInput)) {
      setFormError('올바른 시험 날짜를 선택해 주세요.');
      return;
    }

    const nextExams = editingId
      ? exams.map((item) =>
          item.id === editingId
            ? { ...item, name: trimmedName, date: dateInput }
            : item,
        )
      : [...exams, { id: createId(), name: trimmedName, date: dateInput }];

    setExams(nextExams);
    saveExams(nextExams);
    resetForm();
  }

  function handleEdit(exam: ExamTarget) {
    setEditingId(exam.id);
    setNameInput(exam.name);
    setDateInput(exam.date);
    setFormError(null);
    nameInputRef.current?.focus();
    nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function handleDelete(id: string) {
    const nextExams = exams.filter((item) => item.id !== id);
    setExams(nextExams);
    saveExams(nextExams);
    if (editingId === id) {
      resetForm();
    }
  }

  return (
    <section className="dday-wrapper" aria-label="시험 D-Day 카운터">
      <form
        className={`dday-form-card ${editingExam ? 'is-editing' : ''}`}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="dday-form-header">
          <h2 className="dday-form-title">
            {editingExam ? '시험 수정' : '새 시험 추가'}
          </h2>
          {editingExam && (
            <span className="dday-editing-pill">{editingExam.name}</span>
          )}
        </div>

        <div className="dday-controls">
          <div className="dday-field">
            <div className="dday-label-row">
              <label className="dday-label" htmlFor="exam-name-input">
                시험 이름
              </label>
              {previewIcon && (
                <span className="dday-icon-preview" title={`${previewIcon.label} 대표 이미지 적용됨`}>
                  <span
                    className="dday-icon-preview-wrap"
                    data-category={previewIcon.category}
                  >
                    <img
                      className="dday-icon-preview-img"
                      src={previewIcon.src}
                      alt={`${previewIcon.label} 미리보기`}
                    />
                  </span>
                  <span>{previewIcon.label}</span>
                </span>
              )}
            </div>
            <input
              ref={nameInputRef}
              id="exam-name-input"
              className="dday-input"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="예: AWS SAA, CCNA, 정보처리기사"
              maxLength={40}
            />
          </div>

          <div className="dday-field">
            <label className="dday-label" htmlFor="exam-date-input">
              시험 날짜
            </label>
            <input
              id="exam-date-input"
              className="dday-input"
              type="date"
              value={dateInput}
              onChange={(e) => {
                setDateInput(e.target.value);
                if (formError) setFormError(null);
              }}
            />
          </div>

          <div className="dday-form-actions">
            {editingExam && (
              <button
                type="button"
                className="dday-btn dday-btn-secondary"
                onClick={resetForm}
              >
                취소
              </button>
            )}
            <button type="submit" className="dday-btn dday-btn-primary">
              {editingExam ? '수정 저장' : '추가'}
            </button>
          </div>
        </div>

        {formError && (
          <p className="dday-form-error" role="alert">
            {formError}
          </p>
        )}
      </form>

      <div className="dday-list-header">
        <span className="dday-list-title">등록된 시험</span>
        <span className="dday-list-count">{exams.length}개</span>
      </div>

      {sortedExams.length === 0 ? (
        <div className="dday-empty">
          <p>아직 등록된 시험이 없습니다.</p>
          <p className="dday-empty-sub">위에서 시험 이름과 날짜를 입력해 추가해 보세요.</p>
        </div>
      ) : (
        <div className="dday-list">
          {sortedExams.map((meta) => {
            const { exam, examStart, diffDays, statusClass, chipLabel, badgeText, badgeEmoji, encouragement } = meta;
            const isHighlighted = exam.id === nextUpcomingId;
            const isBeingEdited = exam.id === editingId;
            const examIcon = getExamIcon(exam.name);
            const remainingMs = Math.max(0, examStart - now);
            const hours = Math.floor((remainingMs % 86_400_000) / 3_600_000);
            const minutes = Math.floor((remainingMs % 3_600_000) / 60_000);
            const seconds = Math.floor((remainingMs % 60_000) / 1000);
            const badgeAriaLabel = badgeEmoji ? `${badgeText} ${badgeEmoji}` : badgeText;

            return (
              <article
                key={exam.id}
                className={`dday-card ${statusClass} ${isBeingEdited ? 'is-selected' : ''}`}
              >
                <div className="dday-header">
                  <span className="dday-chip">{chipLabel}</span>
                  <div className="dday-card-actions">
                    <button
                      type="button"
                      className="dday-action-btn"
                      onClick={() => handleEdit(exam)}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      className="dday-action-btn dday-action-delete"
                      onClick={() => handleDelete(exam.id)}
                    >
                      삭제
                    </button>
                  </div>
                </div>

                <div className="dday-main">
                  <div className="dday-info">
                    <div className="dday-exam-heading">
                      <span
                        className="dday-exam-icon-wrap"
                        data-category={examIcon.category}
                        title={examIcon.label}
                      >
                        <img
                          className="dday-exam-icon"
                          src={examIcon.src}
                          alt={`${examIcon.label} 아이콘`}
                          width={44}
                          height={44}
                        />
                      </span>
                      <div className="dday-exam-text">
                        <h3 className="dday-exam-name">{exam.name}</h3>
                        <p className="dday-date">{formatKoreanDate(exam.date)}</p>
                      </div>
                    </div>
                  </div>
                  <p className="dday-badge" aria-label={badgeAriaLabel}>
                    <span className="dday-badge-text">{badgeText}</span>
                    {badgeEmoji && (
                      <span className="dday-badge-emoji" aria-hidden="true">
                        {' '}
                        {badgeEmoji}
                      </span>
                    )}
                  </p>
                </div>

                {isHighlighted && diffDays > 0 && (
                  <div className="dday-timer" aria-label="가장 가까운 시험까지 남은 시간">
                    <div className="dday-timer-box">
                      <span className="dday-timer-value">
                        {String(hours).padStart(2, '0')}
                      </span>
                      <span className="dday-timer-label">시간</span>
                    </div>
                    <div className="dday-timer-box">
                      <span className="dday-timer-value">
                        {String(minutes).padStart(2, '0')}
                      </span>
                      <span className="dday-timer-label">분</span>
                    </div>
                    <div className="dday-timer-box">
                      <span className="dday-timer-value">
                        {String(seconds).padStart(2, '0')}
                      </span>
                      <span className="dday-timer-label">초</span>
                    </div>
                  </div>
                )}

                <p className="dday-footer">{encouragement}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

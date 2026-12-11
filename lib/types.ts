export type UserRole =
    | 'RA'
    | 'CHURCH_ADMIN'
    | 'ASSOCIATION_OFFICER'
    | 'SYSTEM_ADMIN'
    /** Runs an outside organisation's exams. */
    | 'ORG_ADMIN'
    /** An outside candidate sitting an organisation's exams. */
    | 'EXTERNAL';
export type UserStatus = 'PENDING_ACTIVATION' | 'ACTIVE' | 'SUSPENDED';

export interface Rank {
    id: string;
    name: string;
    level: number;
}

export interface Church {
    id: string;
    name: string;
    code: string;
    city?: string;
    state?: string;
    address?: string;
    phone?: string;
    email?: string;
}

export interface User {
    mustChangePassword?: boolean;
    id: string;
    raNumber: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    role: UserRole;
    status: UserStatus;
    churchId: string;
    rankId?: string;
    churches?: Church;
    ranks?: Rank;
    /** Outside accounts only: the organisation(s) they belong to and their role in each. */
    organisations?: { id: string; name: string; code: string; memberRole: 'ADMIN' | 'PARTICIPANT' }[];
    createdAt: string;
}

export interface Exam {
    id: string;
    title: string;
    rankId: string | null;
    /** Set on an outside organisation's exam; null on the association's. */
    organisationId?: string | null;
    /** Price per candidate (organisation exams); null or 0 is free. */
    fee?: number | null;
    duration: number;
    passMark: number;
    questionCount: number;
    status: 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'COMPLETED';
    resultsReleased: boolean;
    description?: string;
    examDate?: string;
    ranks?: Rank;
    attemptCount?: number;
    /** Computed by the server for the signed-in member (published-exams endpoint only). */
    eligibility?: { eligible: boolean; nextLevel: number; reason?: string };
    /** Whether unpaid annual dues or an unpaid exam fee stop this member starting it. */
    access?: {
        ok: boolean;
        reason?: string;
        needs?: 'DUES' | 'EXAM_FEE' | 'ORG_EXAM';
        examId?: string;
        amount?: number;
        price?: number;
        paid?: number;
        feePaid?: boolean;
    };
}

export interface Question {
    id: string;
    examId: string;
    text: string;
    options: Record<string, string>;
    correctAnswer: 'A' | 'B' | 'C' | 'D';
    marks: number;
}

export interface ExamAttempt {
    id: string;
    userId: string;
    examId: string;
    score: number | null;
    totalPoints: number | null;
    status: 'STARTED' | 'SUBMITTED' | 'GRADED';
    startedAt: string;
    submittedAt?: string;
    completedAt?: string;
    passed?: boolean | null;
    isWithheld?: boolean;
    violationCount?: number;
    cameraStatus?: 'UNKNOWN' | 'ACTIVE' | 'DENIED' | 'UNAVAILABLE';
    autoSubmitted?: boolean;
    examScore?: number;
    ltcScore?: number;
    hikingScore?: number;
    statusDisplay?: string;
    exams?: Exam;
    users?: {
        id: string;
        firstName: string;
        lastName: string;
        raNumber: string;
        churchId?: string;
        churches?: { name: string };
        ranks?: { name: string; level: number };
    };
}

export interface DashboardStats {
    totalRAs: number;
    totalChurches: number;
    activeExams: number;
    examsTaken: number;
}

export interface StudentOption {
    id: number;
    text: string;
}

export interface StudentQuestion {
    id: string;
    text: string;
    points: number;
    type: string;
    options: StudentOption[];
}

export interface ExamAttemptResponse {
    attemptId: string;
    examTitle: string;
    duration: number; // minutes
    timeLeftSeconds?: number; // Server-calculated remaining time
    questions: StudentQuestion[];
    resumed?: boolean;
    startedAt?: string;
    answers?: Record<string, number>;
}

/** One question in a result review, with what the member chose and what was right. */
export interface ReviewQuestion {
    id: string;
    text: string;
    isCorrect: boolean;
    pointsText: string | number;
    correctOptionId?: string;
    studentAnswerId?: string;
    options: { id: string; text: string }[];
}
/** What `/results/:attemptId` returns for the review panel. */
export interface DetailedResult {
    attempt: ExamAttempt;
    questions: ReviewQuestion[];
}

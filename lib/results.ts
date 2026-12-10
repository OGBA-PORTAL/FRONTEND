/**
 * Result outcome helpers. The server decides the outcome (`outcome` on every attempt it returns);
 * the UI must never recompute pass/fail from scores. An attempt is PENDING_ASSESSMENT until LTC & Hiking are entered.
 */
export type Outcome = 'IN_PROGRESS' | 'PENDING_ASSESSMENT' | 'PASSED' | 'FAILED' | 'WITHHELD' | 'SUBMITTED';

interface OutcomeSource {
    outcome?: string | null;
    passed?: boolean | null;
}

export function outcomeOf(a: OutcomeSource): Outcome {
    if (a.outcome) return a.outcome as Outcome;
    if (a.passed === true) return 'PASSED';
    if (a.passed === false) return 'FAILED';
    return 'PENDING_ASSESSMENT';
}

export const attemptPassed = (a: OutcomeSource) => outcomeOf(a) === 'PASSED';
export const attemptFailed = (a: OutcomeSource) => outcomeOf(a) === 'FAILED';
/** Submitted but not yet assessed (LTC/Hiking missing) — neither a pass nor a fail. */
export const attemptPending = (a: OutcomeSource) => outcomeOf(a) === 'PENDING_ASSESSMENT';
export const attemptFinal = (a: OutcomeSource) => attemptPassed(a) || attemptFailed(a);

export const OUTCOME_LABEL: Record<Outcome, string> = {
    IN_PROGRESS: 'In progress',
    PENDING_ASSESSMENT: 'Pending assessment',
    PASSED: 'Passed',
    FAILED: 'Failed',
    WITHHELD: 'Withheld',
    SUBMITTED: 'Submitted',
};

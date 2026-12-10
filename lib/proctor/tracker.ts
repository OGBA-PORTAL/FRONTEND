/** Turns raw per-frame face samples into "incidents". Pure, so it can be reasoned about (and tested) without a camera. */

export type ProctorEventType = 'FACE_MISSING' | 'MULTIPLE_FACES' | 'LOOKING_AWAY' | 'TAB_SWITCH' | 'FULLSCREEN_EXIT';

export interface FaceSample {
    faces: number;
    /** Nose position between the eyes, 0 = left eye, 1 = right eye, ~0.5 = facing the screen. null when unknown. */
    yaw: number | null;
}

/** How long a condition must last before it is an incident. Children fidget, so these are deliberately forgiving. */
export const THRESHOLDS = {
    missingMs: 10_000,
    multipleMs: 3_000,
    awayMs: 4_000,
    /** If the same condition continues after an incident, it can fire again after this long. */
    repeatMs: 20_000,
    yawMin: 0.25,
    yawMax: 0.75,
} as const;

interface Episode {
    since: number | null;
    lastFired: number | null;
}
const fresh = (): Episode => ({ since: null, lastFired: null });

export class IncidentTracker {
    private missing = fresh();
    private multiple = fresh();
    private away = fresh();

    private step(ep: Episode, active: boolean, now: number, afterMs: number): boolean {
        if (!active) {
            ep.since = null;
            ep.lastFired = null;
            return false;
        }
        ep.since ??= now;
        const sustained = now - ep.since >= afterMs;
        const due = ep.lastFired === null || now - ep.lastFired >= THRESHOLDS.repeatMs;
        if (sustained && due) {
            ep.lastFired = now;
            return true;
        }
        return false;
    }

    /** Feed one sample; returns the incidents that just became reportable. */
    update(sample: FaceSample, now: number): ProctorEventType[] {
        const out: ProctorEventType[] = [];
        if (this.step(this.missing, sample.faces === 0, now, THRESHOLDS.missingMs)) out.push('FACE_MISSING');
        if (this.step(this.multiple, sample.faces > 1, now, THRESHOLDS.multipleMs)) out.push('MULTIPLE_FACES');
        const turned =
            sample.faces === 1 &&
            sample.yaw !== null &&
            (sample.yaw < THRESHOLDS.yawMin || sample.yaw > THRESHOLDS.yawMax);
        if (this.step(this.away, turned, now, THRESHOLDS.awayMs)) out.push('LOOKING_AWAY');
        return out;
    }

    reset() {
        this.missing = fresh();
        this.multiple = fresh();
        this.away = fresh();
    }
}

/** BlazeFace keypoints: 0 = right eye, 1 = left eye, 2 = nose tip (image coordinates, normalised). */
export function yawRatio(keypoints: { x: number; y: number }[] | undefined): number | null {
    if (!keypoints || keypoints.length < 3) return null;
    const [a, b, nose] = keypoints;
    const left = Math.min(a.x, b.x);
    const width = Math.abs(a.x - b.x);
    return width < 0.01 ? null : (nose.x - left) / width;
}

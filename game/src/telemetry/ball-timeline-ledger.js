// Ball Timeline Ledger: chronological per-ball event ledger recording timestamped gameplay
// milestones (launches, skill shots, switchbacks, route stamps, carriage locks, multiball,
// bridge saves, wizard mode, drains) with score deltas and live per-ball scoring pace.

const MILESTONE_KINDS = new Set([
  'ball-start',
  'skill-shot',
  'lit-shot',
  'combo',
  'route-start',
  'route-complete',
  'drop-bank-complete',
  'car-locked',
  'multiball-start',
  'super-jackpot',
  'wizard-start',
  'bridge-save',
  'kickback',
  'challenge-complete',
  'tilt',
  'bonus-total',
  'game-over',
]);

function makeBallRecord(ballNumber, startSec, startScore) {
  return {
    ballNumber,
    startSec,
    endSec: null,
    startScore,
    endScore: startScore,
    pointsEarned: 0,
    durationSec: 0,
    majorEvents: 0,
  };
}

/**
 * Create the chronological match & per-ball timeline ledger.
 */
export function createBallTimelineLedger({ maxEvents = 48 } = {}) {
  const events = [];
  const balls = [];
  let activeBall = null;

  function beginBall(ballNumber, elapsedSec = 0, currentScore = 0) {
    if (activeBall && activeBall.endSec === null) {
      closeBall(elapsedSec, currentScore);
    }
    activeBall = makeBallRecord(ballNumber, elapsedSec, currentScore);
    balls.push(activeBall);
    recordEvent('ball-start', `BALL ${ballNumber} SERVED`, {
      ballNumber,
      elapsedSec,
      scoreDelta: 0,
      totalScore: currentScore,
    });
  }

  function closeBall(elapsedSec = 0, currentScore = 0) {
    if (!activeBall) return;
    activeBall.endSec = elapsedSec;
    activeBall.endScore = currentScore;
    activeBall.pointsEarned = Math.max(0, currentScore - activeBall.startScore);
    activeBall.durationSec = Math.max(0, elapsedSec - activeBall.startSec);
  }

  function recordEvent(kind, label, { ballNumber = 1, elapsedSec = 0, scoreDelta = 0, totalScore = 0 } = {}) {
    if (!MILESTONE_KINDS.has(kind)) return null;
    if (activeBall) {
      activeBall.endScore = totalScore;
      activeBall.pointsEarned = Math.max(0, totalScore - activeBall.startScore);
      activeBall.durationSec = Math.max(0, elapsedSec - activeBall.startSec);
      activeBall.majorEvents += 1;
    }
    const item = {
      kind,
      label,
      ballNumber,
      timeSec: Number(elapsedSec.toFixed(2)),
      scoreDelta: Math.round(scoreDelta),
      totalScore: Math.round(totalScore),
    };
    events.push(item);
    if (events.length > maxEvents) events.shift();
    return item;
  }

  function reset() {
    events.length = 0;
    balls.length = 0;
    activeBall = null;
  }

  function snapshot(elapsedSec = 0, currentScore = 0) {
    const ballSummaries = balls.map((b) => {
      const duration = b.endSec !== null ? b.durationSec : Math.max(0, elapsedSec - b.startSec);
      const earned = b.endSec !== null ? b.pointsEarned : Math.max(0, currentScore - b.startScore);
      return {
        ballNumber: b.ballNumber,
        durationSec: Number(duration.toFixed(1)),
        pointsEarned: Math.round(earned),
        pointsPerSec: duration > 0.5 ? Math.round(earned / duration) : 0,
        majorEvents: b.majorEvents,
      };
    });
    const totalDuration = ballSummaries.reduce((acc, b) => acc + b.durationSec, 0);
    const avgBallTimeSec = ballSummaries.length ? Number((totalDuration / ballSummaries.length).toFixed(1)) : 0;

    return {
      ballsLogged: ballSummaries.length,
      avgBallTimeSec,
      balls: ballSummaries,
      recentMilestones: events.slice(-10),
      totalMilestones: events.length,
    };
  }

  return {
    beginBall,
    closeBall,
    recordEvent,
    reset,
    snapshot,
  };
}

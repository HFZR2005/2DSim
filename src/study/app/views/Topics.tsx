import { useState } from 'preact/hooks';
import { deleteSubject } from '../api';
import type { SessionRecord, SubjectStat, TestRecord } from '../types';
import { ActionButton, useActionStatus } from '../ActionButton';
import {
  daysSince,
  formatLoggedAt,
  formatPercent,
  formatRecency,
  formatWeek,
  lastWeeks,
  recencyKind,
  weekVisited,
} from '../format';
import { paperPoints, ProgressChart, Sparkline, topicPoints, type ProgressPoint } from '../ProgressChart';
import { signalColor } from '../../signal';

type Props = {
  studentId: string | null;
  subjects: SubjectStat[];
  sessions: SessionRecord[];
  tests: TestRecord[];
  canWrite?: boolean;
  onSubjectDeleted: (subject: string) => void;
};

const WEEK_COUNT = 8;

function topicDates(sessions: SessionRecord[], subject: string, name: string): string[] {
  return sessions
    .filter((session) => session.subject === subject && session.topic === name)
    .map((session) => session.created_at);
}

function trackDates(tests: TestRecord[], subject: string, name: string): string[] {
  return tests
    .filter((test) => test.subject === subject && test.track === name)
    .map((test) => test.created_at);
}

function StatsTable({
  rows,
  nameHeader,
  countHeader,
  pointsFor,
}: {
  rows: SubjectStat['topics'];
  nameHeader: string;
  countHeader: string;
  pointsFor: (name: string) => ProgressPoint[];
}) {
  if (rows.length === 0) {
    return <p class="empty">None yet.</p>;
  }
  return (
    <table>
      <thead>
        <tr>
          <th>{nameHeader}</th>
          <th>{countHeader}</th>
          <th>Average</th>
          <th class="progress-col">Progress</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name}>
            <td>{row.name}</td>
            <td>{row.count}</td>
            <td>
              {row.averageSignal === null ? (
                <span class="muted">—</span>
              ) : (
                <span class="signal-inline">
                  <span class="signal-dot" style={{ background: signalColor(row.averageSignal) }} />
                  {formatPercent(row.averageSignal)}
                </span>
              )}
            </td>
            <td class="progress-col">
              <Sparkline points={pointsFor(row.name)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RecencyGrid({
  label,
  nameHeader,
  items,
  datesFor,
}: {
  label: string;
  nameHeader: string;
  items: SubjectStat['topics'];
  datesFor: (name: string) => string[];
}) {
  const weeks = lastWeeks(WEEK_COUNT);
  const rows = [...items]
    .map((item) => {
      const days = daysSince(item.lastStudied);
      return {
        name: item.name,
        days,
        kind: recencyKind(days),
        visited: weekVisited(datesFor(item.name), weeks),
      };
    })
    .sort((a, b) => b.days - a.days || a.name.localeCompare(b.name));

  if (rows.length === 0) return null;

  return (
    <div class="recency-grid" role="table" aria-label={label}>
      <div class="recency-row recency-head" role="row">
        <span role="columnheader">{nameHeader}</span>
        <span class="recency-weeks" role="columnheader">
          {weeks.map((week) => (
            <span key={week}>{formatWeek(week)}</span>
          ))}
        </span>
        <span class="recency-last" role="columnheader">
          Last
        </span>
      </div>
      {rows.map((row) => (
        <div class="recency-row" role="row" key={row.name}>
          <span role="cell">{row.name}</span>
          <span
            class="recency-weeks"
            role="cell"
            aria-label={
              row.visited.some(Boolean)
                ? `Visited ${weeks
                    .filter((_, index) => row.visited[index])
                    .map((week) => formatWeek(week))
                    .join(', ')}`
                : 'No visits in eight weeks'
            }
          >
            {weeks.map((week, index) => (
              <i
                key={week}
                class={row.visited[index] ? 'on' : undefined}
                title={`${formatWeek(week)}${row.visited[index] ? ' · visited' : ''}`}
              />
            ))}
          </span>
          <span class={`recency-chip is-${row.kind}`} role="cell">
            {formatRecency(row.days)}
          </span>
        </div>
      ))}
    </div>
  );
}

function SubjectDeleteButton({
  studentId,
  subject,
  onDeleted,
}: {
  studentId: string;
  subject: SubjectStat;
  onDeleted: (subject: string) => void;
}) {
  const action = useActionStatus();
  const [armed, setArmed] = useState(false);
  const practiceCount = subject.topics.reduce((sum, topic) => sum + topic.count, 0);
  const testCount = subject.tracks.reduce((sum, track) => sum + track.count, 0);
  const parts = [
    practiceCount ? `${practiceCount} topic ${practiceCount === 1 ? 'log' : 'logs'}` : null,
    testCount ? `${testCount} paper${testCount === 1 ? '' : 's'}` : null,
  ].filter(Boolean);
  const summary = parts.length ? `${subject.subject} and its ${parts.join(' and ')}` : subject.subject;

  async function remove() {
    try {
      await action.runAndHoldOk(() => deleteSubject(studentId, subject.subject));
      onDeleted(subject.subject);
    } catch {
      return;
    }
  }

  if (!armed) {
    return (
      <button type="button" class="text-btn danger" onClick={() => setArmed(true)}>
        Delete subject
      </button>
    );
  }

  return (
    <div class="subject-delete-confirm">
      <p>This deletes {summary}. It cannot be undone.</p>
      <div class="subject-delete-actions">
        <button type="button" class="text-btn" disabled={action.busy} onClick={() => setArmed(false)}>
          Cancel
        </button>
        <ActionButton
          type="button"
          class="text-btn danger"
          status={action.status}
          idle="Delete"
          loading="Deleting"
          ok="Deleted"
          error="Couldn't delete"
          onClick={() => void remove()}
        />
      </div>
    </div>
  );
}

export function Topics({ studentId, subjects, sessions, tests, canWrite = true, onSubjectDeleted }: Props) {

  if (!studentId) {
    return (
      <section class="page">
        <h1>Subjects</h1>
        <p class="empty">Open a student from Home to see their subjects.</p>
      </section>
    );
  }

  if (subjects.length === 0) {
    return (
      <section class="page">
        <h1>Subjects</h1>
        <p class="empty">No logs yet for this student.</p>
      </section>
    );
  }

  return (
    <section class="page">
      <h1>Subjects</h1>
      {subjects.map((subject) => {
        const practiceCount = subject.topics.reduce((sum, topic) => sum + topic.count, 0);
        const testCount = subject.tracks.reduce((sum, track) => sum + track.count, 0);
        const lastAt = [...subject.topics, ...subject.tracks]
          .map((row) => row.lastStudied)
          .sort((a, b) => b.localeCompare(a))[0];
        return (
          <article key={subject.subject} class="topic-card">
            <header class="topic-card-head">
              <div>
                <h3>{subject.subject}</h3>
                <p class="muted">
                  {practiceCount} {practiceCount === 1 ? 'topic' : 'topics'}
                  {' · '}
                  {testCount} {testCount === 1 ? 'paper' : 'papers'}
                  {lastAt ? ` · Last ${formatLoggedAt(lastAt)}` : ''}
                </p>
              </div>
              {subject.averageSignal !== null ? (
                <span class="signal-badge" style={{ background: signalColor(subject.averageSignal) }}>
                  {formatPercent(subject.averageSignal)}
                </span>
              ) : null}
            </header>
            <section class="progress-block">
              <h2>Retrospective</h2>
              <RecencyGrid
                label={`${subject.subject} topic recency`}
                nameHeader="Topic"
                items={subject.topics}
                datesFor={(name) => topicDates(sessions, subject.subject, name)}
              />
              <RecencyGrid
                label={`${subject.subject} series recency`}
                nameHeader="Series"
                items={subject.tracks}
                datesFor={(name) => trackDates(tests, subject.subject, name)}
              />
            </section>
            <section class="progress-block">
              <h2>Results</h2>
              <ProgressChart
                points={[...topicPoints(sessions, subject.subject), ...paperPoints(tests, subject.subject)]}
              />
              <h4 class="section-label">Topics</h4>
              <StatsTable
                rows={subject.topics}
                nameHeader="Topic"
                countHeader="Logs"
                pointsFor={(name) => topicPoints(sessions, subject.subject, name)}
              />
              <h4 class="section-label">Series</h4>
              <StatsTable
                rows={subject.tracks}
                nameHeader="Series"
                countHeader="Papers"
                pointsFor={(name) => paperPoints(tests, subject.subject, name)}
              />
            </section>
            {canWrite && (
              <SubjectDeleteButton
                studentId={studentId}
                subject={subject}
                onDeleted={onSubjectDeleted}
              />
            )}
          </article>
        );
      })}
    </section>
  );
}

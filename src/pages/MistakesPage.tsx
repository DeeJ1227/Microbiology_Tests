import { Link, useNavigate } from 'react-router-dom'
import { usePractice } from '../hooks/usePractice'
import { getPdfHref } from '../lib/practice'

export function MistakesPage() {
  const {
    mistakeRecords,
    beginMistakePractice,
    clearMistakes,
    removeMistake,
    getQuestionById,
  } = usePractice()
  const navigate = useNavigate()

  const mistakes = mistakeRecords
    .map((record) => ({
      record,
      question: getQuestionById(record.questionId),
    }))
    .filter(
      (
        item,
      ): item is {
        record: (typeof mistakeRecords)[number]
        question: NonNullable<ReturnType<typeof getQuestionById>>
      } => Boolean(item.question),
    )

  function handleStartMistakePractice() {
    const nextSession = beginMistakePractice()

    if (nextSession) {
      navigate('/practice')
    }
  }

  if (!mistakes.length) {
    return (
      <div className="page-stack">
        <section className="panel empty-state">
          <span className="eyebrow">Mistake notebook</span>
          <h1>错题本还是空的</h1>
          <p>开始做题后，答错的题目会自动记录在这里，方便你在手机上集中复习。</p>
          <div className="cta-row">
            <Link className="primary-button" to="/chapters">
              去选章练习
            </Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="page-stack">
      <section className="panel compact-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Mistake notebook</span>
            <h1>错题本</h1>
          </div>
          <div className="toolbar-actions">
            <button className="primary-button" onClick={handleStartMistakePractice} type="button">
              只练错题
            </button>
            <button className="ghost-button" onClick={clearMistakes} type="button">
              清空错题本
            </button>
          </div>
        </div>

        <div className="selection-summary">
          <div className="summary-pill">
            错题数量 <strong>{mistakes.length}</strong>
          </div>
          <div className="summary-pill">
            适合手机复习 <strong>Yes</strong>
          </div>
        </div>
      </section>

      <section className="mistake-grid">
        {mistakes.map(({ record, question }) => (
          <article className="panel mistake-card" key={record.questionId}>
            <div className="mistake-card-top">
              <span className="chapter-chip">Chapter {question.chapterId}</span>
              <span className="chapter-count">错了 {record.wrongCount} 次</span>
            </div>

            <h2 className="mistake-question">{question.prompt}</h2>

            <div className="mistake-answer-row">
              <span className="mistake-answer-pill is-wrong">
                上次选：{record.lastSelectedKey}
              </span>
              <span className="mistake-answer-pill is-correct">
                正确：{record.correctKey}
              </span>
              <span className="mistake-answer-pill">
                更新时间：
                {' '}
                {new Date(record.lastAnsweredAt).toLocaleString('zh-CN', {
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <p className="mistake-answer-text">
              正确选项内容：
              {' '}
              {question.options.find((option) => option.key === question.answerKey)?.text}
            </p>

            <div className="practice-actions">
              {question.hasFigure ? (
                <a
                  className="ghost-button"
                  href={getPdfHref(question.sourcePdf, question.sourcePage)}
                  rel="noreferrer"
                  target="_blank"
                >
                  查看原题图示
                </a>
              ) : null}
              <button
                className="secondary-button"
                onClick={() => removeMistake(record.questionId)}
                type="button"
              >
                从错题本移除
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}

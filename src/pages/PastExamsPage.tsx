import { Link } from 'react-router-dom'
import { usePastExamBank } from '../hooks/usePastExamBank'

export function PastExamsPage() {
  const { pastExamBank, loading, error, reload } = usePastExamBank()

  if (loading || !pastExamBank) {
    return (
      <div className="page-stack">
        <section className="status-panel">
          <span className="eyebrow">Past exams</span>
          <h1>正在加载历年真题</h1>
          <p>题目和解析已经生成，这里正在读取两套历年卷的数据。</p>
        </section>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-stack">
        <section className="status-panel">
          <span className="eyebrow">Past exams</span>
          <h1>历年真题加载失败</h1>
          <p>{error}</p>
          <button className="primary-button" onClick={reload} type="button">
            重新加载
          </button>
        </section>
      </div>
    )
  }

  const generatedAt = new Date(pastExamBank.generatedAt).toLocaleString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  return (
    <div className="page-stack">
      <section className="panel hero-panel">
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Past exam mode</span>
            <h1>历年真题练习</h1>
            <p className="lead">
              这里会按整套试卷进行练习。已经能直接复用题库答案和解析的题目会优先补上，
              其余题目则使用你后来生成的 AI 答案和解析。
            </p>
          </div>

          <aside className="panel inset-panel">
            <span className="eyebrow">数据概况</span>
            <div className="metric-grid">
              <article className="metric-card">
                <strong>{pastExamBank.exams.length}</strong>
                <span>套历年卷</span>
              </article>
              <article className="metric-card">
                <strong>
                  {pastExamBank.exams.reduce(
                    (total, exam) => total + exam.summary.totalQuestions,
                    0,
                  )}
                </strong>
                <span>总题数</span>
              </article>
              <article className="metric-card">
                <strong>
                  {pastExamBank.exams.reduce(
                    (total, exam) => total + exam.questions.filter((q) => q.answerKey).length,
                    0,
                  )}
                </strong>
                <span>已有答案</span>
              </article>
              <article className="metric-card">
                <strong>{generatedAt}</strong>
                <span>最近生成</span>
              </article>
            </div>
          </aside>
        </div>
      </section>

      <section className="exam-grid">
        {pastExamBank.exams.map((exam) => {
          const answered = exam.questions.filter((question) => question.answerKey).length
          const explained = exam.questions.filter((question) => question.aiExplanation).length

          return (
            <article className="panel exam-card" key={exam.id}>
              <div className="chapter-card-top">
                <span className="chapter-chip">{exam.title}</span>
                <span className="chapter-count">{exam.summary.totalQuestions} 题</span>
              </div>

              <div className="exam-card-body">
                <h2>{exam.sourcePdf}</h2>
                <p>
                  已有答案 {answered} 题，已有解析 {explained} 题，自动复用
                  {' '}
                  {exam.summary.autoFilled}
                  {' '}
                  题。
                </p>
              </div>

              <div className="chapter-pill-row">
                <span className="chapter-pill">精确命中 {exam.summary.exactMatches}</span>
                <span className="chapter-pill">高置信匹配 {exam.summary.highMatches}</span>
                <span className="chapter-pill">人工复核 {exam.summary.reviewMatches}</span>
              </div>

              <div className="chapter-card-footer">
                <span className="panel-note">试卷模式下按原顺序做题，点选后立即显示答案。</span>
                <Link className="primary-button" to={`/past-exams/${exam.id}`}>
                  进入真题
                </Link>
              </div>
            </article>
          )
        })}
      </section>
    </div>
  )
}

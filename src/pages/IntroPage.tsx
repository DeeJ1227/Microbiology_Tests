import { Link } from 'react-router-dom'
import { usePractice } from '../hooks/usePractice'

export function IntroPage() {
  const { questionBank, session, mistakeRecords } = usePractice()
  const generatedAt = new Date(questionBank.generatedAt).toLocaleString('zh-CN', {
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
            <span className="eyebrow">Chapter practice front end</span>
            <h1>微生物学期中选择题练习台</h1>
            <p className="lead">
              题库来自 `mid_exam/tests` 全部章节 PDF，目前整理出
              {' '}
              {questionBank.totalQuestions}
              {' '}
              道选择题。
              你可以按章节自由组合、手机刷题、即时看答案，并把做错的题自动收进错题本。
            </p>

            <div className="cta-row">
              <Link className="primary-button" to="/chapters">
                开始选章
              </Link>
              {session ? (
                <Link className="secondary-button" to="/practice">
                  继续当前练习
                </Link>
              ) : null}
              <Link className="ghost-button" to="/mistakes">
                查看错题本
              </Link>
            </div>
          </div>

          <aside className="panel inset-panel">
            <span className="eyebrow">练习范围</span>
            <div className="metric-grid">
              <article className="metric-card">
                <strong>{questionBank.chapters.length}</strong>
                <span>个章节</span>
              </article>
              <article className="metric-card">
                <strong>{questionBank.totalQuestions}</strong>
                <span>道选择题</span>
              </article>
              <article className="metric-card">
                <strong>{mistakeRecords.length}</strong>
                <span>道错题已记录</span>
              </article>
              <article className="metric-card">
                <strong>手机友好</strong>
                <span>可直接上线 Netlify</span>
              </article>
            </div>
            <p className="panel-note">题库生成时间：{generatedAt}</p>
          </aside>
        </div>
      </section>

      <section className="feature-grid">
        <article className="panel feature-card">
          <span className="eyebrow">01</span>
          <h2>多章节混练</h2>
          <p>可按复习进度勾选任意章节，开始时统一乱序，整轮练习顺序保持固定。</p>
        </article>

        <article className="panel feature-card">
          <span className="eyebrow">02</span>
          <h2>错题自动沉淀</h2>
          <p>一旦答错，题目会自动进入本地错题本，可在手机上随时回看或单独再练。</p>
        </article>

        <article className="panel feature-card">
          <span className="eyebrow">03</span>
          <h2>上线后手机直开</h2>
          <p>项目已整理成静态站点结构，适合直接部署到 Netlify，通过手机浏览器访问。</p>
        </article>
      </section>

      <section className="panel compact-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">How it works</span>
            <h2>使用流程</h2>
          </div>
          <Link className="ghost-button" to="/chapters">
            前往章节页
          </Link>
        </div>

        <div className="timeline-grid">
          <article className="timeline-step">
            <strong>前言</strong>
            <p>确认题库范围、总题量和当前错题数。</p>
          </article>
          <article className="timeline-step">
            <strong>选章</strong>
            <p>勾选一个或多个章节，开始本轮随机练习。</p>
          </article>
          <article className="timeline-step">
            <strong>刷题</strong>
            <p>一次一题，点击选项后立刻显示正确答案与反馈。</p>
          </article>
          <article className="timeline-step">
            <strong>错题本</strong>
            <p>错题自动沉淀，可直接发起“只练错题”的移动端复习。</p>
          </article>
        </div>
      </section>
    </div>
  )
}

export type OptionKey = 'A' | 'B' | 'C' | 'D'

export interface QuestionOption {
  key: OptionKey
  text: string
}

export interface ChapterMeta {
  id: number
  title: string
  questionCount: number
  sourcePdf: string
}

export interface Question {
  id: string
  chapterId: number
  chapterTitle: string
  number: number
  prompt: string
  options: QuestionOption[]
  answerKey: OptionKey
  sourcePdf: string
  sourcePage?: number
  hasFigure: boolean
  aiExplanation?: AiExplanation
}

export interface AiExplanation {
  model: string
  generatedAt: string
  explanation: string
  optionExplanations: Partial<Record<OptionKey, string>>
  confidence: 'high' | 'medium' | 'low'
}

export interface QuestionBank {
  generatedAt: string
  totalQuestions: number
  chapters: ChapterMeta[]
  questions: Question[]
}

export interface PracticeAnswer {
  questionId: string
  selectedKey: OptionKey
  isCorrect: boolean
  answeredAt: string
}

export type PracticeMode = 'chapters' | 'mistakes'

export interface PracticeSession {
  mode: PracticeMode
  title: string
  selectedChapterIds: number[]
  questionOrder: string[]
  currentIndex: number
  answers: PracticeAnswer[]
  startedAt: string
}

export interface MistakeRecord {
  questionId: string
  chapterId: number
  lastSelectedKey: OptionKey
  correctKey: OptionKey
  wrongCount: number
  lastAnsweredAt: string
}

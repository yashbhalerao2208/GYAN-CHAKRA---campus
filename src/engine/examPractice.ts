export interface DiagnosticQuestion {
  id: string;
  subject: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  topicTag: string;
}

export interface DiagnosticEvaluation {
  subject: string;
  totalQuestions: number;
  correctCount: number;
  readinessPct: number;
  weakTopics: string[];
  needsMentorMatch: boolean;
}

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  {
    id: 'q-be-1',
    subject: 'Basic Electrical',
    prompt: 'According to Kirchhoff’s Voltage Law (KVL), the algebraic sum of voltages around any closed loop is:',
    options: ['Equal to source current', 'Zero', 'Infinite', 'Equal to total resistance'],
    correctIndex: 1,
    topicTag: 'KVL & Mesh Analysis',
  },
  {
    id: 'q-be-2',
    subject: 'Basic Electrical',
    prompt: 'In a Thevenin equivalent circuit, R_th is found by:',
    options: [
      'Shorting voltage sources and opening current sources',
      'Opening all voltage sources',
      'Doubling load resistance',
      'Ignoring independent sources',
    ],
    correctIndex: 0,
    topicTag: 'Thevenin Theorem',
  },
  {
    id: 'q-be-3',
    subject: 'Basic Electrical',
    prompt: 'In a pure inductive AC circuit, current lags voltage by:',
    options: ['0°', '45°', '90°', '180°'],
    correctIndex: 2,
    topicTag: 'AC Phasors',
  },
  {
    id: 'q-em-1',
    subject: 'Engineering Mechanics',
    prompt: 'A body is in static equilibrium in a plane when:',
    options: [
      'ΣFx = 0 only',
      'ΣFx = 0, ΣFy = 0, and ΣM = 0',
      'Velocity is increasing',
      'Friction coefficient is zero',
    ],
    correctIndex: 1,
    topicTag: 'Static Equilibrium',
  },
  {
    id: 'q-em-2',
    subject: 'Engineering Mechanics',
    prompt: 'Limiting friction force is directly proportional to:',
    options: ['Area of contact', 'Normal reaction', 'Mass squared', 'Velocity'],
    correctIndex: 1,
    topicTag: 'Friction & Wedges',
  },
  {
    id: 'q-em-3',
    subject: 'Engineering Mechanics',
    prompt: 'Lami’s Theorem applies to:',
    options: [
      'Two parallel forces',
      'Three coplanar concurrent forces in equilibrium',
      'Any four non-coplanar forces',
      'Rotational inertia',
    ],
    correctIndex: 1,
    topicTag: 'Coplanar Forces',
  },
  {
    id: 'q-dsa-1',
    subject: 'Data Structures',
    prompt: 'Worst-case time complexity of Binary Search on a sorted array of size n is:',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    topicTag: 'Searching & Complexity',
  },
  {
    id: 'q-dsa-2',
    subject: 'Data Structures',
    prompt: 'Which data structure is used for Breadth-First Search (BFS) traversal?',
    options: ['Stack', 'Queue', 'Min-Heap', 'Trie'],
    correctIndex: 1,
    topicTag: 'Graph Traversals',
  },
  {
    id: 'q-dsa-3',
    subject: 'Data Structures',
    prompt: 'Average-case lookup complexity of a well-sized Hash Table is:',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
    correctIndex: 0,
    topicTag: 'Hashing',
  },
];

export function evaluateDiagnosticQuiz(
  subject: string,
  answersByQuestionId: Readonly<Record<string, number>>,
): DiagnosticEvaluation {
  const qs = DIAGNOSTIC_QUESTIONS.filter((q) => q.subject === subject);
  if (qs.length === 0) {
    return {
      subject,
      totalQuestions: 0,
      correctCount: 0,
      readinessPct: 100,
      weakTopics: [],
      needsMentorMatch: false,
    };
  }

  let correctCount = 0;
  const weakTopics: string[] = [];

  for (const q of qs) {
    const picked = answersByQuestionId[q.id];
    if (picked === q.correctIndex) {
      correctCount += 1;
    } else {
      weakTopics.push(q.topicTag);
    }
  }

  const readinessPct = Math.round((correctCount / qs.length) * 100);
  return {
    subject,
    totalQuestions: qs.length,
    correctCount,
    readinessPct,
    weakTopics,
    needsMentorMatch: readinessPct < 80,
  };
}

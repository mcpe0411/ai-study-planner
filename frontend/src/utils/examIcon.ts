import awsIcon from '../assets/exam-aws.jpg';
import cloudIcon from '../assets/exam-cloud.jpg';
import codingIcon from '../assets/exam-coding.jpg';
import databaseIcon from '../assets/exam-database.jpg';
import defaultIcon from '../assets/exam-default.jpg';
import languageIcon from '../assets/exam-language.svg';
import networkIcon from '../assets/exam-network.jpg';
import securityIcon from '../assets/exam-security.jpg';

export type ExamCategory =
  | 'aws'
  | 'network'
  | 'cloud'
  | 'security'
  | 'database'
  | 'coding'
  | 'language'
  | 'default';

export interface ExamIconInfo {
  category: ExamCategory;
  src: string;
  label: string;
}

interface ExamRule {
  category: ExamCategory;
  src: string;
  label: string;
  patterns: RegExp[];
}

const EXAM_ICON_RULES: ExamRule[] = [
  {
    category: 'aws',
    src: awsIcon,
    label: 'AWS',
    patterns: [
      /aws/i,
      /amazon\s*web\s*services/i,
      /아마존\s*웹/,
      /saa-?c0\d/i,
      /sap-?c0\d/i,
      /dva-?c0\d/i,
      /soa-?c0\d/i,
      /clf-?c0\d/i,
      /ans-?c0\d/i,
      /scs-?c0\d/i,
    ],
  },
  {
    category: 'network',
    src: networkIcon,
    label: '네트워크',
    patterns: [
      /ccna|ccnp|ccie/i,
      /cisco|시스코/i,
      /network\+|net\+/i,
      /네트워크|network/i,
      /정보통신/i,
      /tcp\s*\/?\s*ip/i,
      /라우터|스위치|방화벽/i,
      /무선설비|통신설비/i,
    ],
  },
  {
    category: 'security',
    src: securityIcon,
    label: '보안',
    patterns: [
      /정보보안|보안기사|보안산업기사|개인정보/i,
      /security\+|cissp|cisa|cism|ceh|oscp/i,
      /security|보안|해킹|침해|포렌식/i,
      /cppg|is-?ms/i,
    ],
  },
  {
    category: 'cloud',
    src: cloudIcon,
    label: '클라우드',
    patterns: [
      /azure|애저/i,
      /\bgcp\b|google\s*cloud|구글\s*클라우드/i,
      /\bncp\b|naver\s*cloud|네이버\s*클라우드/i,
      /kubernetes|k8s|쿠버네티스|\bcka\b|\bckad\b|\bcks\b/i,
      /docker|도커|terraform|테라폼|devops|데브옵스/i,
      /cloud|클라우드/i,
    ],
  },
  {
    category: 'database',
    src: databaseIcon,
    label: '데이터베이스',
    patterns: [
      /sqld|sqlp|\bsql\b/i,
      /adsp|\badp\b/i,
      /빅데이터|빅분기|데이터분석|데이터베이스|\bdb\b/i,
      /oracle|오라클|mysql|postgres|mongodb|redis|dba/i,
      /database|analytics|data\s*engineer/i,
    ],
  },
  {
    category: 'coding',
    src: codingIcon,
    label: 'IT·개발',
    patterns: [
      /정보처리기사|정처기|정보처리산업기사|정보처리기능사/i,
      /컴퓨터활용능력|컴활|사무자동화|워드프로세서/i,
      /리눅스|linux|rhcsa|rhce|lpic/i,
      /python|파이썬|java|자바|javascript|typescript|react|spring|node/i,
      /알고리즘|코딩|코테|프로그래밍|개발|소프트웨어|software/i,
    ],
  },
  {
    category: 'language',
    src: languageIcon,
    label: '어학',
    patterns: [
      /toeic|토익|toefl|토플|opic|오픽|ielts|아이엘츠|teps|텝스/i,
      /jlpt|jpt|일본어|hsk|중국어|delf|프랑스어|dele|스페인어/i,
      /영어|어학|회화|speaking|english|japanese|chinese/i,
    ],
  },
];

const DEFAULT_EXAM_ICON: ExamIconInfo = {
  category: 'default',
  src: defaultIcon,
  label: '시험',
};

export function getExamIcon(examName: string): ExamIconInfo {
  const normalized = examName.trim();
  if (!normalized) {
    return DEFAULT_EXAM_ICON;
  }

  for (const rule of EXAM_ICON_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(normalized))) {
      return {
        category: rule.category,
        src: rule.src,
        label: rule.label,
      };
    }
  }

  return DEFAULT_EXAM_ICON;
}

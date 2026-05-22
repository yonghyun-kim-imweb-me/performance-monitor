const axios = require('axios');

// ==================== 시간 유틸리티 ====================

function getCurrentTime() {
  // UTC 시간을 그대로 ISO 문자열로 반환
  // 프론트엔드에서 한국시간으로 변환하여 표시
  return new Date().toISOString();
}

function getKoreaDateTimeString() {
  const now = new Date();
  const koreaTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));
  
  // 한국시간 기준으로 날짜/시간 문자열 생성
  const year = koreaTime.getUTCFullYear();
  const month = String(koreaTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(koreaTime.getUTCDate()).padStart(2, '0');
  const hours = String(koreaTime.getUTCHours()).padStart(2, '0');
  const minutes = String(koreaTime.getUTCMinutes()).padStart(2, '0');
  const seconds = String(koreaTime.getUTCSeconds()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// ==================== 문제점 추출 ====================

function extractDiagnostics(lighthouseResult) {
  const audits = lighthouseResult.audits;
  const issues = [];

  // LCP 체크 (2.5초 초과)
  if (audits['largest-contentful-paint']) {
    const lcp = audits['largest-contentful-paint'].numericValue / 1000;
    if (lcp > 2.5) {
      issues.push(`LCP 느림 (${lcp.toFixed(2)}초) - 주요 콘텐츠 로딩 지연`);
    }
  }

  // FCP 체크 (1.8초 초과)
  if (audits['first-contentful-paint']) {
    const fcp = audits['first-contentful-paint'].numericValue / 1000;
    if (fcp > 1.8) {
      issues.push(`FCP 느림 (${fcp.toFixed(2)}초) - 첫 콘텐츠 표시 지연`);
    }
  }

  // TBT 체크 (200ms 초과)
  if (audits['total-blocking-time']) {
    const tbt = audits['total-blocking-time'].numericValue;
    if (tbt > 200) {
      issues.push(`TBT 높음 (${tbt.toFixed(0)}ms) - JavaScript 실행 시간 과다`);
    }
  }

  // CLS 체크 (0.1 초과)
  if (audits['cumulative-layout-shift']) {
    const cls = audits['cumulative-layout-shift'].numericValue;
    if (cls > 0.1) {
      issues.push(`CLS 높음 (${cls.toFixed(3)}) - 레이아웃 불안정`);
    }
  }

  // INP 체크는 measurePageSpeed에서 별도 처리 (CrUX field data 기반)

  // Speed Index 체크 (3.4초 초과)
  if (audits['speed-index']) {
    const si = audits['speed-index'].numericValue / 1000;
    if (si > 3.4) {
      issues.push(`Speed Index 느림 (${si.toFixed(2)}초) - 시각적 로딩 지연`);
    }
  }

  // TTI 체크 (3.8초 초과)
  if (audits['interactive']) {
    const tti = audits['interactive'].numericValue / 1000;
    if (tti > 3.8) {
      issues.push(`TTI 느림 (${tti.toFixed(2)}초) - 인터랙션 지연`);
    }
  }

  return issues;
}

// ==================== 개선 제안 추출 ====================

function extractOpportunities(lighthouseResult) {
  const audits = lighthouseResult.audits;
  const opportunities = [];

  // 더 많은 Lighthouse audit 항목 추가 (15개 → 25개)
  const opportunityAudits = [
    'render-blocking-resources',
    'unused-css-rules',
    'unused-javascript',
    'modern-image-formats',
    'offscreen-images',
    'unminified-css',
    'unminified-javascript',
    'efficient-animated-content',
    'duplicated-javascript',
    'legacy-javascript',
    'total-byte-weight',
    'uses-optimized-images',
    'uses-text-compression',
    'uses-responsive-images',
    'server-response-time',
    // 추가 audit 항목들
    'mainthread-work-breakdown',
    'bootup-time',
    'dom-size',
    'font-display',
    'third-party-summary',
    'largest-contentful-paint-element',
    'layout-shift-elements',
    'long-tasks',
    'non-composited-animations',
    'unsized-images'
  ];

  const auditLabels = {
    'render-blocking-resources': '렌더링 차단 리소스 제거',
    'unused-css-rules': '사용하지 않는 CSS 제거',
    'unused-javascript': '사용하지 않는 JavaScript 제거',
    'modern-image-formats': '최신 이미지 형식 사용',
    'offscreen-images': '화면 밖 이미지 지연 로딩',
    'unminified-css': 'CSS 압축',
    'unminified-javascript': 'JavaScript 압축',
    'efficient-animated-content': '효율적인 애니메이션',
    'duplicated-javascript': '중복 JavaScript 제거',
    'legacy-javascript': '레거시 JavaScript 제거',
    'total-byte-weight': '전체 페이로드 크기 줄이기',
    'uses-optimized-images': '이미지 최적화',
    'uses-text-compression': '텍스트 압축 사용',
    'uses-responsive-images': '반응형 이미지 사용',
    'server-response-time': '서버 응답 시간 단축',
    // 추가 audit 라벨
    'mainthread-work-breakdown': '메인 스레드 작업 최소화',
    'bootup-time': 'JavaScript 실행 시간 단축',
    'dom-size': 'DOM 크기 줄이기',
    'font-display': '웹폰트 로딩 최적화',
    'third-party-summary': '서드파티 코드 영향 줄이기',
    'largest-contentful-paint-element': 'LCP 요소 최적화',
    'layout-shift-elements': '레이아웃 시프트 유발 요소 수정',
    'long-tasks': '긴 작업 분할하기',
    'non-composited-animations': '합성 애니메이션 사용',
    'unsized-images': '이미지 크기 명시'
  };

  opportunityAudits.forEach(auditId => {
    const audit = audits[auditId];
    if (audit && audit.score !== null && audit.score < 1) {
      const savings = audit.numericValue || 0;
      // 50ms 이상이면 수집 (기존 100ms → 50ms로 완화)
      if (savings > 50) {
        const label = auditLabels[auditId] || auditId;
        const savingsText = savings > 1000
          ? `약 ${(savings / 1000).toFixed(1)}초 개선 가능`
          : `약 ${savings.toFixed(0)}ms 개선 가능`;

        opportunities.push(`${label}: ${savingsText}`);
      }
    }
  });

  // 더 많은 개선사항 수집 (최대 20개)
  return opportunities.slice(0, 20);
}

// ==================== 성능 측정 ====================

async function measurePageSpeed(url, network = 'Mobile') {
  const apiKey = process.env.PAGESPEED_API_KEY;
  
  if (!apiKey) {
    throw new Error('PAGESPEED_API_KEY가 설정되지 않았습니다.');
  }

  console.log(`측정 시작: ${url} (${network})`);

  const strategy = network === 'Mobile' ? 'mobile' : 'desktop';
  
  // PageSpeed API는 기본적으로 throttling을 적용
  // Mobile: Slow 4G
  // Desktop: Lighthouse의 기본 Desktop throttling 사용
  
  const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed`;

  try {
    const response = await axios.get(apiUrl, {
      params: {
        url: url,
        strategy: strategy,
        category: 'performance',
        key: apiKey,
        locale: 'ko'
      },
      timeout: 180000  // 3분으로 증가 (120초 → 180초)
    });

    const lighthouseResult = response.data.lighthouseResult;
    const categories = lighthouseResult.categories;
    const audits = lighthouseResult.audits;
    const loadingExp = response.data.loadingExperience;

    const performanceScore = Math.round(categories.performance.score * 100);

    // INP: CrUX field data (p75, ms). 트래픽이 적은 URL은 null
    const inp = loadingExp?.metrics?.INTERACTION_TO_NEXT_PAINT?.percentile ?? null;

    const metrics = {
      fcp: audits['first-contentful-paint']?.numericValue / 1000 || 0,
      lcp: audits['largest-contentful-paint']?.numericValue / 1000 || 0,
      tbt: audits['total-blocking-time']?.numericValue || 0,
      cls: audits['cumulative-layout-shift']?.numericValue || 0,
      speed_index: audits['speed-index']?.numericValue / 1000 || 0,
      tti: audits['interactive']?.numericValue / 1000 || 0,
      inp: inp
    };

    const issues = extractDiagnostics(lighthouseResult);

    // INP 진단 (field data 있을 때만)
    if (inp !== null) {
      if (inp > 500) {
        issues.push(`INP 나쁨 (${inp}ms) - 인터랙션 응답 심각 지연`);
      } else if (inp > 200) {
        issues.push(`INP 개선 필요 (${inp}ms) - 인터랙션 응답 지연`);
      }
    }

    const suggestions = extractOpportunities(lighthouseResult);

    // Lighthouse 점수 기반 상태 (기존 데이터와 일관성 유지)
    // CWV 통과 여부는 프론트엔드에서 lcp/cls/inp 컬럼으로 별도 표시
    let status = 'Good';
    if (performanceScore === 0) status = 'Failed';
    else if (performanceScore < 50) status = 'Poor';
    else if (performanceScore < 90) status = 'Needs Improvement';

    // ⭐ 한국시간으로 저장 ⭐
    const result = {
      url: url,
      network: network,
      measured_at: getCurrentTime(),  // UTC 시간 ISO 문자열 (프론트엔드에서 한국시간으로 표시)
      performance_score: performanceScore,
      status: status,
      fcp: metrics.fcp,
      lcp: metrics.lcp,
      tbt: metrics.tbt,
      cls: metrics.cls,
      inp: metrics.inp,
      speed_index: metrics.speed_index,
      tti: metrics.tti,
      measurement_time: getKoreaDateTimeString(),  // 한국시간 문자열
      issues: issues.length > 0 ? issues.join(' | ') : null,
      suggestions: suggestions.length > 0 ? suggestions.join(' | ') : null
    };

    console.log(`✅ 완료: ${url} - ${performanceScore}점 (${getKoreaDateTimeString()})`);
    if (result.issues) {
      console.log(`  ⚠️  문제점: ${result.issues.substring(0, 80)}...`);
    }
    if (result.suggestions) {
      console.log(`  💡 개선안: ${result.suggestions.substring(0, 80)}...`);
    }

    return result;

  } catch (error) {
    console.error(`❌ 측정 실패: ${url}`, error.message);
    throw error;
  }
}

module.exports = {
  measurePageSpeed
};
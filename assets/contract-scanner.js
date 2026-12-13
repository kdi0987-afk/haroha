/* =========================================================
   하루툴 — AI 계약서·약관 3초 독소조항 스캐너
   원칙: 붙여넣은 계약서 원문은 브라우저 밖으로 나가지 않습니다.
        서버 전송 없음 · 저장 없음 (localStorage도 쓰지 않습니다)
   규칙 버전: 2026-12-13
   ========================================================= */
(function () {
  'use strict';

  var RULE_VERSION = '2026-12-13';
  var MAX_LEN = 12000;

  var CATS = [
    { id: 'labor', name: '알바·근로', sub: '시급·수당·위약금' },
    { id: 'estate', name: '부동산·임대차', sub: '보증금·수선·해지' },
    { id: 'freelance', name: '프리랜서·외주', sub: '검수·저작권·대금' }
  ];

  var TYPE_LABEL = {
    bad: '불리 신호',
    missing: '필수항목 누락',
    conflict: '상충·모호성',
    recheck: '재확인 필요'
  };

  /* =========================================================
     1. 규칙
     ========================================================= */
  var RULES = [

    /* ---------------- 알바·근로 : 불리 신호 ---------------- */
    {
      cat: 'labor', id: 'lab-package-pay', type: 'bad', sev: 'high', conf: 0.93,
      title: '모든 수당을 월급에 묶어 두었어요',
      re: [
        /(모든|각종|제반|전부)\s*수당[^.\n]{0,6}(포함|포함한|포함한다|포함됨|포함된)/,
        /포괄\s*(임금|역산)/,
        /(급여|월급|임금)[에가]?\s*(모든|각종|제반)\s*수당/
      ],
      why: '실제로 더 오래 일해도 "이미 월급에 들어 있다"며 추가 수당을 받기 어려워질 수 있어요. 포괄임금은 근로시간을 따로 재기 어려운 직무에서만 아주 제한적으로 인정됩니다.',
      q: '연장·야간·휴일 근무가 생기면 그 시간만큼 따로 계산해 더 주시나요? 월급에 포함된 수당 항목과 월 소정근로시간을 계약서에 적어 주실 수 있나요?',
      fix: '"모든 수당 포함" 문구는 빼 주세요. 기본급과 수당 항목을 따로 적고, 연장·야간·휴일 근무가 있으면 근로기준법 제56조에 따라 가산해 지급한다는 한 줄을 넣어 주시면 좋겠습니다.'
    },
    {
      cat: 'labor', id: 'lab-waive-allowance', type: 'bad', sev: 'high', conf: 0.9,
      title: '수당을 미리 포기하게 되어 있어요',
      re: [
        /(연장|야간|휴일|초과|모든)\s*(근로)?\s*수당[을를]?\s*포기/,
        /수당\s*청구권[을를]?\s*포기/
      ],
      why: '근로기준법이 정한 수당은 미리 "안 받겠다"고 해도 효력이 인정되기 어렵습니다. 그래도 조항이 남아 있으면 나중에 다툴 때 불리하게 쓰일 수 있어요.',
      q: '이 조항을 삭제하거나, 수당은 근로기준법에 따라 지급한다는 문구로 바꿔 주실 수 있나요?',
      fix: '"수당 포기" 문구는 삭제해 주세요. 대신 연장·야간·휴일 근무 수당은 근로기준법에 따라 지급한다고 적어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-waive-claim', type: 'bad', sev: 'high', conf: 0.9, neg: false,
      title: '수당을 청구하지 않겠다고 되어 있어요',
      re: [
        /수당[을를]?\s*청구(하지|할\s*수\s*없)/,
        /수당[을를]?\s*받지\s*않(겠|는다|습니다)/
      ],
      why: '수당 청구권을 미리 포기하는 약정은 효력이 인정되기 어렵습니다. 다만 이런 문구가 남아 있으면 급여가 빠졌을 때 항의하기 어렵다고 느끼게 됩니다.',
      q: '수당을 청구하지 않는다는 문구는 빼 주시고, 실제 근무한 시간만큼 수당을 지급한다고 적어 주실 수 있나요?',
      fix: '"수당을 청구하지 않는다" 문구는 삭제해 주세요. 연장·야간·휴일 근무 시간을 기록하고 그에 맞춰 수당을 지급한다고 바꿔 주세요.'
    },
    {
      cat: 'labor', id: 'lab-damage-deduct', type: 'bad', sev: 'high', conf: 0.88,
      title: '급여에서 손해액을 바로 빼기로 되어 있어요',
      re: [
        /손해[액금]?[을를]?\s*(공제|차감)/,
        /(급여|임금)[^.\n]{0,14}손해[^.;\n]{0,10}(공제|차감)/
      ],
      why: '임금은 법령이나 단체협약에 따른 경우가 아니면 한쪽 마음대로 공제할 수 없습니다(근로기준법 제43조). 손해 여부와 금액을 회사가 혼자 정할 수 있게 되면 급여가 줄어도 따지기 어려워요.',
      q: '손해가 났는지, 얼마인지는 누가 어떤 기준으로 정하나요? 급여에서 바로 빼지 않고 사실 확인과 금액 합의 뒤에 정산할 수 있나요?',
      fix: '급여에서 손해액을 바로 공제하는 문구는 빼 주세요. 손해가 확인되면 사실과 금액을 서로 합의한 뒤 정산한다는 문구로 바꿔 주세요.'
    },
    {
      cat: 'labor', id: 'lab-penalty', type: 'bad', sev: 'high', conf: 0.87,
      title: '위약금을 걸어 두었어요',
      re: [
        /위약금/,
        /벌금/,
        /계약금[을를]?\s*몰수/
      ],
      why: '근로계약에서 위약금을 미리 정하는 것은 근로기준법 제20조가 금지하고 있습니다. 실제로 물어야 한다는 말에 부담을 느낄 수 있지만, 효력은 인정되기 어려워요.',
      q: '이 위약금 조항은 삭제해 주실 수 있나요? 실제 손해가 생기면 그때 사실과 금액을 확인해 정산하는 방식은 어떨까요?',
      fix: '"위약금" 조항은 삭제해 주세요. 실제 손해가 생긴 경우에만 사실을 확인해 협의한다는 문구로 바꿔 주세요.'
    },
    {
      cat: 'labor', id: 'lab-training-refund', type: 'bad', sev: 'warn', conf: 0.82,
      title: '교육비를 돌려주라고 되어 있어요',
      re: [
        /(교육비|연수비|교육\s*훈련비)[를]?\s*(반환|상환|변제)/,
        /채용\s*교육[^.\n]{0,15}(비용|반환)/
      ],
      why: '교육비 반환 약정은 회사가 교육을 시키고 그 이익을 가져간 경우, 금액이 과도한 경우 효력이 인정되지 않은 사례가 많습니다. 금액과 반환 기준이 흐리면 다툼이 생겨요.',
      q: '어떤 교육을 받은 경우, 얼마를, 언제까지 반환하는 건가요? 교육 종류와 실제 비용, 반환 기간을 적어 주실 수 있나요?',
      fix: '교육비 반환 조항은 꼭 필요할 때만 남기고, 교육 종류·실제 비용·반환 기간을 구체적으로 적어 주세요. 자발적으로 그만둔 경우가 아니면 반환하지 않는다는 기준도 함께 적어 주시면 좋겠습니다.'
    },
    {
      cat: 'labor', id: 'lab-probation-cut', type: 'bad', sev: 'warn', conf: 0.78,
      title: '수습 기간에 임금을 깎기로 되어 있어요',
      re: [
        /수습[^.\n]{0,30}([0-9]{2}\s*%|감액|최저임금의)/
      ],
      why: '수습 중 임금을 낮추려면 계약기간·직무 같은 요건을 갖춰야 하고, 깎을 수 있는 범위도 정해져 있습니다. 요건 없이 "수습이니까" 깎는 조항은 나중에 차액을 다툴 수 있어요.',
      q: '수습 기간과 감액 비율, 감액이 끝나는 시점을 계약서에 적어 주실 수 있나요? 수습이 끝나면 정상 임금으로 돌아가는지도 확인하고 싶어요.',
      fix: '수습 감액은 기간과 비율을 분명히 적어 주세요. "수습 기간 O개월, 이 기간에도 최저임금 이상으로 지급"처럼 적고 수습 종료 후 임금도 명시해 주시면 좋겠습니다.',
      note: '최저임금은 해마다 바뀝니다. 금액은 고용노동부 고시로 재확인하세요(확인일 2026-12-13).'
    },
    {
      cat: 'labor', id: 'lab-vague-hours', type: 'conflict', sev: 'warn', conf: 0.8,
      title: '근무시간을 회사가 정한다고만 적혀 있어요',
      re: [
        /(근무|근로)\s*시간[은는]?[^.\n)]{0,10}(회사|사업주|사용자)[이가]?\s*(정하는|정할|지정)/
      ],
      why: '하루 몇 시간, 어떤 요일에 일하는지가 계약서에 없으면 실제 근무시간과 급여 계산 기준이 흔들립니다. 근로기준법은 근로시간을 서면으로 밝히도록 하고 있어요.',
      q: '1일 근무시간, 근무 요일, 휴게시간을 계약서에 적어 주실 수 있나요?',
      fix: '"회사가 정하는 바에 따른다" 대신 "1일 O시간, 1주 O시간(근무 요일·시간)"과 휴게시간을 구체적으로 적어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-annual-forfeit', type: 'bad', sev: 'warn', conf: 0.76,
      title: '연차를 못 쓰게 하는 조항이에요',
      re: [
        /연차[^.\n]{0,15}(소멸|포기|사용하지\s*못)/,
        /연차\s*휴가[^.\n]{0,20}(보상하지\s*않|수당\s*없)/
      ],
      why: '연차는 근로자가 사용하는 권리입니다. "못 쓰면 없어진다"는 조항은 사용 촉진 절차를 거치지 않으면 그대로 인정되기 어려워요.',
      q: '연차를 못 쓴 경우 수당으로 받을 수 있나요? 연차 사용을 막는 조건이 있는지도 알고 싶어요.',
      fix: '연차 사용을 제한하는 문구는 빼고, 연차는 근로기준법에 따라 사용하고 미사용분은 수당으로 지급한다고 적어 주세요.'
    },

    /* ---------------- 알바·근로 : 필수항목 ---------------- */
    {
      cat: 'labor', id: 'lab-m-pay', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.9,
      title: '임금(시급·월급)과 계산 방법이 없어요',
      need: [/(시급|일급|월급|기본급|임금|월\s*급여)[^.\n]{0,25}[0-9][0-9,]{2,}\s*원/],
      why: '얼마를 어떤 기준으로 받는지가 없으면, 나중에 급여가 달라도 따지기 어렵습니다. 근로기준법은 임금을 서면으로 밝히도록 하고 있어요.',
      q: '시급(또는 월급)과 계산 기준을 계약서에 적어 주실 수 있나요?',
      fix: '"시급 OO원, 월 기본급 OO원"처럼 금액과 기준을 한 줄 넣어 주세요. 수당이 따로 있으면 항목별로 나눠 적어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-day', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.9,
      title: '임금 지급일이 없어요',
      need: [/(지급일|매월[^.\n]{0,12}[0-9]{1,2}\s*일|매달[^.\n]{0,12}[0-9]{1,2}\s*일|익월[^.\n]{0,12}[0-9]{1,2}\s*일|말일)/],
      why: '언제 들어오는지가 없으면 급여가 늦어져도 기준이 없습니다. 지급일과 지급 방법(계좌)을 함께 적어 두세요.',
      q: '급여 지급일과 지급 방법을 계약서에 적어 주실 수 있나요?',
      fix: '"임금은 매월 O일에 근로자 명의 계좌로 지급한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-hours', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.9,
      title: '근무시간·근무 요일이 없어요',
      need: [/(근무\s*시간|근로\s*시간|소정\s*근로|1\s*일\s*[0-9]+\s*시간|주\s*[0-9]+\s*시간|근무\s*요일)/],
      why: '1일·1주 근무시간이 있어야 급여와 수당을 계산할 수 있어요.',
      q: '1일 근무시간과 근무 요일을 적어 주실 수 있나요?',
      fix: '"1일 O시간, 1주 O시간(월~금 09:00~18:00)"처럼 근무시간과 요일을 적어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-break', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.88,
      title: '휴게시간이 없어요',
      need: [/휴게/],
      why: '4시간 이상 일하면 30분 이상, 8시간이면 1시간 이상의 휴게를 근무 중에 줘야 합니다(근로기준법 제54조).',
      q: '휴게시간은 언제, 얼마 동안인가요?',
      fix: '"1일 8시간 근무 시 휴게시간 1시간을 근무시간 중에 준다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-weekly', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.86,
      title: '주휴수당 이야기가 없어요',
      need: [/(주휴|유급\s*휴일)/],
      why: '주 15시간 이상 일하고 정해진 날 모두 출근하면 주휴수당을 받습니다. 알바 계약서에서 자주 빠지는 항목이에요.',
      q: '주휴수당은 따로 지급되나요, 아니면 시급에 포함되어 있나요?',
      fix: '"주휴수당은 주 15시간 이상 근무 시 별도로 지급한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-copy', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.85,
      title: '계약서를 서면으로 주는 이야기가 없어요',
      need: [/(교부|서면|각\s*1통|1부씩|사본)/],
      why: '근로조건은 서면으로 밝히고 근로자에게 한 부를 줘야 합니다(근로기준법 제17조). 말로만 정하면 나중에 증명할 게 없어요.',
      q: '근로계약서를 서면으로 작성해 한 부씩 나눠 가질 수 있나요?',
      fix: '"본 계약서는 서면으로 작성해 회사와 근로자가 각 1통씩 보관한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-insurance', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.8,
      title: '4대보험 가입 이야기가 없어요',
      need: [/(4대\s*보험|국민연금|건강보험|고용보험|산재)/],
      why: '근로자로 일하면 4대보험 가입 대상인 경우가 많습니다. 계약서에 없으면 가입 여부가 불분명해져요.',
      q: '4대보험은 가입되나요? 가입 시점도 알려 주실 수 있나요?',
      fix: '"회사는 근로자를 4대보험에 가입한다"는 문구와 가입 시점을 적어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-leave', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.72,
      title: '연차·휴가 이야기가 없어요',
      need: [/(연차|유급\s*휴가|휴가)/],
      why: '근무 기간에 따라 연차 유급휴가가 생깁니다. 계약서에 없어도 권리는 있지만, 미리 적어 두면 다툼이 줄어요.',
      q: '연차는 어떻게 발생하고, 언제 쓸 수 있나요?',
      fix: '"근로자는 근로기준법에 따른 연차 유급휴가를 사용할 수 있다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'labor', id: 'lab-m-probation', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.75,
      when: [/수습|시용/],
      need: [/(수습|시용)[^.\n]{0,30}(기간|[0-9]+\s*(개월|주|일))/],
      title: '수습 조건이 흐려요',
      why: '수습을 둔다고만 적고 기간·임금·평가 기준이 없으면, 수습이 끝나는 시점이나 조건을 두고 다툼이 생깁니다.',
      q: '수습 기간은 언제까지이고, 수습 중 임금과 정식 전환 기준은 어떻게 되나요?',
      fix: '"수습 기간 O개월, 수습 중 임금 O원, 수습 종료 후 임금 O원"처럼 기간과 조건을 적어 주세요.'
    },

    /* ---------------- 부동산·임대차 : 불리 신호 ---------------- */
    {
      cat: 'estate', id: 'est-rights-waive', type: 'bad', sev: 'high', conf: 0.9,
      title: '권리를 전부 포기한다고 되어 있어요',
      re: [
        /(일체의?|모든)\s*권리[을를]?\s*포기/,
        /권리[을를]?\s*포기한다/,
        /(임차인|을)[은는이가]?[^.\n]{0,12}권리[을를]?\s*포기/
      ],
      why: '한 줄로 모든 권리를 포기한다고 적으면, 보증금을 돌려받거나 수리를 요구할 권리까지 미리 내려놓는 모양이 됩니다. 이런 포괄적 포기 조항은 분쟁에서 불리하게 쓰여요.',
      q: '이 조항은 어떤 권리를 말하는 건가요? 삭제하거나, 법에서 정한 권리는 그대로 둔다는 문구로 바꿔 주실 수 있나요?',
      fix: '"일체의 권리를 포기한다" 문구는 삭제해 주세요. 법령상 임차인의 권리는 계약으로 빼앗을 수 없다는 문구로 바꿔 주시면 좋겠습니다.'
    },
    {
      cat: 'estate', id: 'est-entry', type: 'bad', sev: 'high', conf: 0.88,
      title: '집주인이 언제든 들어올 수 있게 되어 있어요',
      re: [
        /(임대인|집주인|갑)[^.\n]{0,12}(언제든지|언제나|마음대로|임의로|별도\s*통보\s*없이|사전\s*통보\s*없이|사전\s*동의\s*없이)[^.\n]{0,25}(출입|들어가|방문)/,
        /(임대인|집주인|갑)[^.\n]{0,12}(출입|방문)할\s*수\s*있다/
      ],
      why: '사는 집은 주거의 자유로 보호됩니다. 통보 없는 출입을 허용하는 조항은 문제가 될 때 임차인을 불리하게 만들고, 무단 출입은 형사 문제가 될 수도 있어요.',
      q: '출입은 미리 연락하고 시간을 정해, 제가 있을 때 가능하다고 바꿔 주실 수 있나요? 누수·화재 같은 긴급한 경우만 예외로 두면 좋겠어요.',
      fix: '출입 조항을 "임대인은 임차인의 사전 동의를 받은 뒤 출입한다. 다만 누수·화재 등 긴급한 경우에는 즉시 통보 후 출입할 수 있다"로 바꿔 주세요.'
    },
    {
      cat: 'estate', id: 'est-unilateral', type: 'bad', sev: 'high', conf: 0.86,
      title: '임대인이 마음대로 해지·인상할 수 있게 되어 있어요',
      re: [
        /(임대인|갑)[^.\n]{0,18}(언제든지|임의로|일방적으로|사정과\s*관계없이)[^.\n]{0,25}(해지|해제|인상|증액|올릴|올린)/,
        /일방적으로\s*(해지|인상|증액)/,
        /(월세|차임|보증금)[을를]?\s*(임의로|일방적으로|사정\s*없이)\s*(인상|증액|올릴)/
      ],
      why: '주택임대차보호법은 계약 갱신과 차임 인상 범위를 정해 두고 있습니다. "언제든지 해지·인상" 조항은 그 보호 범위를 넘을 수 있어요.',
      q: '해지와 인상은 법이 정한 절차와 기간을 지켜서 한다고 명시해 주실 수 있나요?',
      fix: '"언제든지 해지·인상" 문구는 빼 주세요. 해지는 법정 통지 기간을 지켜 서면으로 하고, 차임 인상은 법이 정한 범위 안에서 협의한다고 적어 주세요.'
    },
    {
      cat: 'estate', id: 'est-deposit-forfeit', type: 'bad', sev: 'high', conf: 0.9,
      title: '보증금을 몰취한다고 되어 있어요',
      re: [
        /보증금[을를]?\s*(몰취|몰수|전액\s*공제|반환하지\s*않)/,
        /몰취/
      ],
      why: '보증금을 통째로 가져가는 조항은 실제 손해보다 과하면 법원이 줄일 수 있습니다(민법 제398조). 미납 차임·파손처럼 실제 손해를 정산하는 방식이 안전해요.',
      q: '보증금에서 무엇을 빼는지 항목을 정하고, 나머지는 퇴거할 때 돌려받는다고 적어 주실 수 있나요?',
      fix: '보증금 몰취 조항은 "미납 차임·관리비와 임차인이 부담할 손해를 정산한 뒤 나머지를 반환한다"로 바꿔 주세요.'
    },
    {
      cat: 'estate', id: 'est-repair-all', type: 'bad', sev: 'warn', conf: 0.82,
      title: '수리를 전부 세입자 부담으로 했어요',
      re: [
        /(모든|전부|일체의?)\s*(수선|수리|보수)[을를]?\s*(임차인|을)[이가]?\s*부담/,
        /(수선|수리)[비]?[을를]?\s*(전부|모두|일체)[^.\n]{0,8}(임차인|을)\s*부담/,
        /임차인[의]?\s*부담으로\s*(수선|수리|보수)/
      ],
      why: '구조나 설비처럼 집 자체의 큰 수리는 임대인 부담이 원칙입니다. 모든 수선을 세입자에게 넘기면 보일러·배관 같은 큰 고장도 떠안게 돼요.',
      q: '구조·설비 수리는 임대인, 사용하면서 생긴 작은 파손만 임차인 부담으로 나눠 주실 수 있나요?',
      fix: '수선 조항을 "구조·설비의 주요 수선은 임대인이 부담하고, 임차인은 고의·과실로 인한 파손만 부담한다"로 바꿔 주세요.'
    },
    {
      cat: 'estate', id: 'est-maintenance-up', type: 'bad', sev: 'warn', conf: 0.8,
      title: '관리비를 임대인이 정하기로 되어 있어요',
      re: [
        /관리비[을를]?\s*(인상|증액|올릴)/,
        /관리비[은는]?[^.\n]{0,6}(임대인|갑)[이가]?\s*(정한다|정할|결정)/
      ],
      why: '관리비는 실제로 쓴 만큼 정산하는 게 보통입니다. 임대인이 일방적으로 정하면 매달 부담이 얼마가 될지 알 수 없어요.',
      q: '관리비 항목과 금액을 적어 주시고, 증액할 때는 미리 알려 주실 수 있나요?',
      fix: '관리비는 항목과 금액을 적고, 실제 사용량이 달라지면 정산서를 주고 정산한다고 바꿔 주세요. 증액은 사전에 서면으로 알린다는 문구도 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-rent-increase-rate', type: 'bad', sev: 'warn', conf: 0.74,
      title: '차임 인상 비율이 적혀 있어요',
      re: [
        /(월세|차임)[^.\n]{0,12}([0-9]{1,2})\s*%\s*(인상|올릴)/,
        /(월세|차임)[^.\n]{0,12}(매년|매\s*2년)[^.\n]{0,8}(인상|올린)/
      ],
      why: '차임 인상은 법이 정한 범위 안에서만 요구할 수 있습니다. 계약서에 적힌 비율이 그 범위를 넘으면 그대로 따를 필요가 없어요.',
      q: '인상 비율을 법이 정한 범위 안에서 협의한다고 바꿔 주실 수 있나요?',
      fix: '"매년 O% 인상" 같은 문구는 빼고, 차임 인상은 법이 정한 범위 안에서 서로 협의한다고 적어 주세요.',
      note: '증액 상한은 현행 주택임대차보호법 기준을 재확인하세요(확인일 2026-12-13).'
    },

    /* ---------------- 부동산·임대차 : 필수항목 ---------------- */
    {
      cat: 'estate', id: 'est-m-term', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.9,
      title: '계약 기간이 없어요',
      need: [/(계약\s*기간|임대\s*기간|[0-9]{4}\s*년[^.\n]{0,14}[0-9]{1,2}\s*월)/],
      why: '언제부터 언제까지인지가 없으면 갱신·해지 시점을 다툴 수 있습니다.',
      q: '계약 시작일과 종료일을 적어 주실 수 있나요?',
      fix: '"2027년 1월 1일부터 2028년 1월 1일까지"처럼 기간을 한 줄 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-m-deposit', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.92,
      title: '보증금 금액이 없어요',
      need: [/보증금/],
      why: '보증금 액수와 반환 시기가 없으면 나중에 돌려받을 기준이 없습니다.',
      q: '보증금 액수와 반환 시기를 적어 주실 수 있나요?',
      fix: '"보증금 O원, 계약 종료·명도 시 반환한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-m-rent', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.9,
      title: '차임(월세)이 없어요',
      need: [/(월세|차임)/],
      why: '매달 얼마를 내는지가 없으면 납부·연체 기준이 흔들립니다.',
      q: '월 차임과 납부일을 적어 주실 수 있나요?',
      fix: '"월 차임 O원, 매월 O일에 납부한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-m-payday', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.82,
      title: '차임 납부일이 없어요',
      need: [/(납부일|매월[^.\n]{0,12}[0-9]{1,2}\s*일|매달[^.\n]{0,12}[0-9]{1,2}\s*일|차임[^.\n]{0,14}지급)/],
      why: '납부일이 없으면 연체 여부를 따지기 어렵고, 늦게 내도 문제가 생길 수 있어요.',
      q: '차임은 매월 며칠까지 내는 건가요?',
      fix: '"차임은 매월 O일까지 낸다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-m-repair', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.84,
      title: '수선·수리 의무가 누구에게 있는지 없어요',
      need: [/(수선|수리|보수)/],
      why: '어디까지 임대인이 고쳐 주는지 없으면, 보일러나 배관이 고장 났을 때 비용 다툼이 생겨요.',
      q: '수선은 어디까지 임대인이 부담하나요?',
      fix: '"구조·설비의 주요 수선은 임대인이 부담한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-m-restore', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.78,
      title: '원상복구 기준이 없어요',
      need: [/(원상복구|원상회복)/],
      why: '원상복구 범위가 없으면 퇴거할 때 어디까지 고쳐야 하는지 다툼이 생깁니다.',
      q: '원상복구는 어디까지인가요? 통상적인 사용으로 생긴 마모는 빼 주시나요?',
      fix: '"임차인은 원상복구하되, 통상의 사용에 따른 마모는 제외한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-m-renewal', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.76,
      title: '해지·갱신 통지 기간이 없어요',
      need: [/(해지|갱신)[^.\n]{0,22}(통지|통보|[0-9]+\s*개월|[0-9]+\s*일\s*전)/],
      why: '해지나 갱신을 언제까지 알려야 하는지 없으면, 나가야 하는 날짜가 갑자기 정해질 수 있어요.',
      q: '해지·갱신은 며칠 전까지 알려야 하나요?',
      fix: '"해지하려면 O개월 전에 서면으로 통지한다"는 문구를 넣어 주세요.'
    },

    /* ---------------- 부동산·임대차 : 상충 ---------------- */
    {
      cat: 'estate', id: 'est-c-deposit', kind: 'conflict', type: 'conflict', sev: 'high', conf: 0.9,
      title: '본문과 특약의 보증금이 달라요',
      check: function (text) {
        var sp = splitSpecial(text);
        if (!sp) return null;
        var b = depositIn(sp.body, 0), s = depositIn(sp.special, sp.specialAt);
        if (b && s && b.value !== s.value) return { a: b, b: s };
        return null;
      },
      why: '같은 계약 안에서 보증금이 두 가지로 적혀 있으면, 나중에 어느 쪽이 진짜인지 다투게 됩니다. 서명 전에 한쪽으로 정리해야 해요.',
      q: '본문에는 O원, 특약에는 O원으로 적혀 있는데 어느 쪽이 실제 조건인가요?',
      fix: '본문과 특약의 보증금을 같은 금액으로 맞춰 주세요. 특약에서 바꾼 조건이라면 본문도 함께 고쳐 주시면 좋겠습니다.'
    },
    {
      cat: 'estate', id: 'est-c-return-order', kind: 'conflict', type: 'conflict', sev: 'warn', conf: 0.72,
      title: '보증금을 언제 돌려받는지 순서가 없어요',
      re: [],
      check: function (text) {
        var hasDeposit = /보증금/.test(text);
        var hasMove = /(명도|퇴거|열쇠|인도)/.test(text);
        var hasOrder = /(동시|명도[^.\n]{0,12}(날|후|하고\s*나서)|원상회복\s*후|정산\s*후|반환[^.\n]{0,10}(전|후))/.test(text);
        if (hasDeposit && hasMove && !hasOrder) return { noQuote: true };
        return null;
      },
      why: '집을 비우는 것과 보증금을 받는 것 사이에 순서가 없으면, 열쇠를 넘긴 뒤에도 돈을 못 받는 상황이 생길 수 있어요.',
      q: '보증금은 명도와 동시에, 또는 며칠 안에 돌려받는 걸로 정할 수 있나요?',
      fix: '"임차인이 명도함과 동시에 임대인은 보증금을 반환한다"처럼 순서와 시점을 한 줄로 정해 주세요.'
    },
    {
      cat: 'estate', id: 'est-c-restore-standard', kind: 'conflict', type: 'conflict', sev: 'warn', conf: 0.7,
      title: '어디까지 원상복구인지 기준이 없어요',
      check: function (text) {
        var hasRestore = /(원상복구|원상회복)/.test(text);
        var hasStandard = /(통상\s*(손모|마모)|자연\s*마모|감가상각|고의[·,\s]*과실)/.test(text);
        if (hasRestore && !hasStandard) return { noQuote: true };
        return null;
      },
      why: '오래 살면서 생긴 자국까지 다 물어내라고 하면, 보증금이 예상보다 많이 깎일 수 있어요. "통상 손모는 제외" 한 줄이 큰 차이를 만듭니다.',
      q: '통상적인 사용으로 생긴 마모는 원상복구에서 빼 주실 수 있나요?',
      fix: '"원상복구는 하되 통상의 사용에 따른 마모(통상 손모)는 제외한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'estate', id: 'est-c-maintenance-settle', kind: 'conflict', type: 'conflict', sev: 'warn', conf: 0.7,
      title: '관리비 정산 방법이 없어요',
      check: function (text) {
        var hasFee = /관리비/.test(text);
        var hasSettle = /(정산|정산서|고지|내역|사용량)/.test(text);
        if (hasFee && !hasSettle) return { noQuote: true };
        return null;
      },
      why: '관리비를 어떻게 계산하고 언제 정산하는지 없으면, 매달 청구서 금액을 확인할 기준이 없어요.',
      q: '관리비 항목과 정산 방법을 적어 주실 수 있나요?',
      fix: '"관리비는 항목별 금액을 적고, 매월 정산서를 발급한다"는 문구를 넣어 주세요.'
    },

    /* ---------------- 프리랜서·외주 : 불리 신호 ---------------- */
    {
      cat: 'freelance', id: 'fr-unlimited-revision', type: 'bad', sev: 'high', conf: 0.9,
      title: '수정을 무제한으로 요청할 수 있게 되어 있어요',
      re: [
        /무제한[^.\n]{0,10}수정/,
        /수정[을를]?\s*(무제한|횟수\s*제한\s*없|제한\s*없이|몇\s*번이든)/,
        /횟수\s*제한\s*없/
      ],
      why: '수정 횟수에 끝이 없으면 일이 계속 늘어나도 대금은 그대로입니다. 실제로 프리랜서가 가장 많이 겪는 손해예요.',
      q: '수정은 몇 회까지 무상인가요? 그 뒤 추가 작업은 별도 비용으로 협의할 수 있나요?',
      fix: '"수정은 2회까지 무상으로 하며, 그 이후는 별도 협의한다"로 바꿔 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-inspection-none', type: 'bad', sev: 'high', conf: 0.9,
      title: '검수 기한이 없거나 비어 있어요',
      re: [
        /검수\s*(기한|기간)[^.\n]{0,18}(없|정하지|미정|공란|별도\s*협의|추후|협의)/,
        /검수\s*(기한|기간)\s*[:：]\s*(없음|[-_])/
      ],
      why: '검수 기한이 없으면 "아직 확인 중"이라는 이유로 대금 지급이 계속 미뤄질 수 있습니다. 기한과 간주 승인 조항이 같이 있어야 안전해요.',
      q: '검수는 며칠 안에 끝내는 걸로 정할 수 있나요? 기간 안에 말이 없으면 승인으로 본다는 문구도 넣어 주세요.',
      fix: '"발주처는 결과물을 받은 날부터 5일 이내에 검수하고, 기간 안에 이의를 말하지 않으면 승인된 것으로 본다"로 바꿔 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-refund-full', type: 'bad', sev: 'high', conf: 0.88,
      title: '결과물이 마음에 안 들면 전액 환불이라고 해요',
      re: [
        /전액\s*환불/,
        /(용역비|대금|보수)[을를]?\s*전액\s*(반환|환불)/
      ],
      why: '취향 차이로 전액 환불이 되면, 일한 시간과 비용을 모두 떠안게 됩니다. 검수 기준과 환불 범위를 나눠 두는 게 안전해요.',
      q: '환불은 어떤 경우에, 어느 범위까지인가요? 이미 진행한 부분의 대금은 어떻게 되나요?',
      fix: '"검수 기준에 미달하는 경우 완료된 부분의 대금을 정산한 뒤 나머지를 환불한다"로 바꿔 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-rights-all', type: 'bad', sev: 'warn', conf: 0.8,
      title: '모든 권리를 한 번에 넘기게 되어 있어요',
      re: [
        /(모든|전부|일체의?)\s*(권리|저작권)[^.\n]{0,14}(양도|이전|귀속)/
      ],
      why: '대가에 저작권 이전이 포함된 건지, 2차 사용 범위가 어디까지인지가 흐리면 나중에 내 작업물을 못 쓰게 됩니다.',
      q: '저작권 이전 범위와 2차 사용(포트폴리오·홍보) 범위를 정해 주실 수 있나요? 이전 대가도 대금에 포함된 건가요?',
      fix: '"최종 대금을 받은 뒤 결과물의 저작재산권을 발주처에 양도한다. 다만 수급인은 포트폴리오로 사용할 수 있다"로 바꿔 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-termination-nopay', type: 'bad', sev: 'high', conf: 0.88, neg: false,
      title: '중간에 해지하면 대금을 안 준다고 되어 있어요',
      re: [
        /(해지|해제)[^.\n]{0,25}(대금|잔금|기성|보수)[을를]?\s*(지급하지\s*않|미지급|지급\s*않)/,
        /(대금|잔금|기성금?)[을를]?\s*지급하지\s*않(는다|습니다|고)/
      ],
      why: '발주처 사정으로 중간에 그만두면서 대금을 주지 않으면, 그때까지 일한 시간이 그대로 사라집니다. 진행한 만큼은 받을 수 있어야 해요.',
      q: '중도 해지 시 이미 완료한 부분의 대금은 어떻게 정산되나요?',
      fix: '"발주처가 중도에 해지하는 경우 수급인은 완료한 부분에 대한 기성 대금을 청구할 수 있다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-force-majeure', type: 'bad', sev: 'warn', conf: 0.78,
      title: '불가항력·지연 책임을 모두 내 쪽으로 넘겼어요',
      re: [
        /불가항력[^.\n]{0,25}(책임|배상|부담)/,
        /지연[에의]?\s*(대한)?\s*(책임|지연\s*배상|지체상금)[은는]?[^.\n]{0,8}(수급인|을|받는\s*자)[이가]?\s*부담/,
        /지체상금/
      ],
      why: '내가 어찌할 수 없는 사정(천재지변, 발주처 자료 지연)까지 내 책임이 되면 대금이 깎이거나 배상까지 떠안게 됩니다.',
      q: '불가항력이나 발주처 사정으로 생긴 지연은 서로 책임지지 않는 걸로 정할 수 있나요?',
      fix: '"천재지변 등 불가항력과 발주처 사정으로 인한 지연은 양쪽 모두 책임지지 않는다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-thirdparty', type: 'bad', sev: 'warn', conf: 0.72,
      title: '제3자 저작물 책임을 모두 내가 지게 되어 있어요',
      re: [
        /제3자[의]?\s*(저작물|권리|지식재산)[^.\n]{0,25}(책임|배상)/,
        /(모든|일체의?)\s*책임[을를]?\s*(수급인|받는\s*자)[이가]?\s*부담/
      ],
      why: '폰트·이미지 라이선스는 발주처가 지정한 경우도 많습니다. 모든 책임을 내가 지면, 발주처가 준 자료 때문에 생긴 문제까지 떠안게 돼요.',
      q: '발주처가 제공한 자료나 지정한 폰트 때문에 생긴 문제도 제 책임인가요?',
      fix: '"수급인은 사용한 폰트·이미지의 라이선스를 확인하고, 발주처가 제공한 자료로 생긴 문제는 발주처가 책임진다"로 나눠 주세요.'
    },

    /* ---------------- 프리랜서·외주 : 필수항목 ---------------- */
    {
      cat: 'freelance', id: 'fr-m-scope', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.9,
      title: '업무 범위·산출물이 없어요',
      need: [/(업무\s*범위|과업|용역\s*(내용|범위)|산출물|납품물|결과물)/],
      why: '무엇을 어디까지 만드는지 없으면, "이것도 해 달라"는 요청을 거절하기 어려워집니다.',
      q: '산출물 종류와 수량, 형식을 계약서에 적어 주실 수 있나요?',
      fix: '"산출물: 로고 1종, 응용 시안 2종 (AI·PNG 원본)"처럼 무엇을 몇 개 만드는지 적어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-m-payday', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.9,
      title: '대금 지급일이 없어요',
      need: [/(지급일|지급\s*기일|지급\s*일|[0-9]+\s*일\s*이내\s*지급|즉시\s*지급|말일)/],
      why: '금액만 있고 언제 주는지가 없으면, 일이 끝나도 대금이 계속 미뤄질 수 있어요.',
      q: '대금은 검수 후 며칠 안에 지급되는 걸로 정할 수 있나요?',
      fix: '"발주처는 검수 완료 후 7일 이내에 대금을 지급한다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-m-inspection', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.86,
      title: '검수 절차가 아예 없어요',
      need: [/검수/],
      why: '검수 기준과 기한이 없으면, 결과물을 냈는데도 "확인 중"이라는 말에 대금이 묶일 수 있어요.',
      q: '검수 기한과 기준, 이의를 말하는 방법을 정해 주실 수 있나요?',
      fix: '"검수는 결과물을 받은 날부터 5일 이내에 하고, 기간 안에 이의가 없으면 승인으로 본다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-m-inspection-criteria', kind: 'conflict', type: 'conflict', sev: 'warn', conf: 0.74,
      when: [/검수/],
      need: [/검수[^.\n]{0,40}(기준|합격|승인|이의|[0-9]+\s*일\s*이내|기한|기간)/],
      title: '검수 기준·기간이 흐려요',
      why: '검수 이야기는 있는데 기준이나 기간이 없으면, 합격 여부를 상대방 마음대로 정할 수 있게 됩니다.',
      q: '검수 기준과 기간, 기간 안에 말이 없으면 승인으로 본다는 조항을 넣어 주실 수 있나요?',
      fix: '"검수 기준: OO, 기간: 5일, 기간 안에 이의가 없으면 승인"처럼 기준과 기간을 함께 적어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-m-termination-pay', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.82,
      title: '중도해지 때 기성 대금 이야기가 없어요',
      need: [/(중도\s*)?(해지|해제)[^.\n]{0,30}(기성|진행\s*분|완료\s*분|대금)/],
      why: '중간에 계약이 끝나면 진행한 만큼의 대금을 어떻게 정산하는지가 없으면, 일한 시간이 사라질 수 있어요.',
      q: '중도 해지 시 완료한 부분의 대금 정산 기준을 적어 주실 수 있나요?',
      fix: '"중도 해지 시 수급인은 완료한 부분에 대한 기성 대금을 청구할 수 있다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-m-thirdparty', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.74,
      title: '제3자 저작물·라이선스 이야기가 없어요',
      need: [/(제3자|초상권|상표|폰트|라이선스|저작권\s*침해)/],
      why: '폰트·사진·아이콘은 라이선스를 어기면 나중에 문제가 될 수 있어요. 누가 확인하고 책임지는지 정해 두는 게 좋습니다.',
      q: '사용할 폰트·이미지의 라이선스는 누가 확인하고, 문제가 생기면 누가 책임지나요?',
      fix: '"수급인은 사용한 폰트·이미지의 라이선스를 확인하고, 발주처가 제공한 자료에 대해서는 발주처가 책임진다"는 문구를 넣어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-m-tax', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.7,
      title: '세금계산서·원천징수 이야기가 없어요',
      need: [/(세금\s*계산서|부가세|원천\s*징수|3\.3)/],
      why: '세금계산서 발행 시점과 원천징수 여부가 없으면, 받는 금액이 예상과 달라질 수 있어요.',
      q: '세금계산서는 언제 발행하고, 원천징수는 어떻게 하나요?',
      fix: '"대금은 부가세 별도이며, 세금계산서 발행 후 지급한다(또는 3.3% 원천징수)"는 문구를 넣어 주세요.'
    },
    {
      cat: 'freelance', id: 'fr-m-revision-limit', kind: 'missing', type: 'missing', sev: 'warn', conf: 0.78,
      when: [/(수정|보완)/],
      need: [/(수정|보완)[^.\n]{0,20}(횟수|[0-9]+\s*회|무상)/],
      title: '수정 횟수에 상한이 없어요',
      why: '수정은 몇 번까지 무상인지 정해 두지 않으면, 끝없는 요청에 계속 응하게 됩니다.',
      q: '무상 수정은 몇 회까지인지 정해 주실 수 있나요?',
      fix: '"수정은 2회까지 무상으로 하며, 그 이후는 별도 비용으로 협의한다"는 문구를 넣어 주세요.'
    },

    /* ---------------- 공통 : 재확인 ---------------- */
    {
      cat: 'labor', id: 'rc-minwage', kind: 'recheck', type: 'recheck', sev: 'warn', conf: 0.6,
      when: [/(시급|일급|최저임금)/],
      title: '금액이 최저임금 이상인지 다시 확인하세요',
      why: '최저임금과 4대보험 요율은 해마다 바뀝니다. 이 화면은 금액을 단정하지 않고, 계약서에 적힌 숫자만 보여 드려요.',
      q: '계약서에 적힌 시급이 올해 최저임금 이상인가요?',
      fix: '계약 금액이 올해 최저임금 이상인지 고용노동부 고시로 확인하세요. 확인일 2026-12-13 기준으로 다시 봐 주세요.',
      note: '최저임금은 매년 새로 고시됩니다. 하루툴은 금액을 외워서 판단하지 않습니다.'
    },
    {
      cat: 'estate', id: 'rc-deposit-safe', kind: 'recheck', type: 'recheck', sev: 'warn', conf: 0.55,
      when: [/보증금/],
      title: '보증금은 계약서만으로 지켜지지 않아요',
      why: '전입신고와 확정일자를 갖춰야 보증금을 우선해서 돌려받을 수 있습니다. 계약서에 이 이야기가 없어도 꼭 챙기세요.',
      q: '전입신고와 확정일자는 언제까지 하면 되나요?',
      fix: '이사 당일 전입신고를 하고, 다음 날 확정일자를 받아 두세요. 보증금이 크면 반환보증보험 가입도 확인해 보세요.',
      note: '이 항목은 계약서 조항이 아니라, 서명 후에 챙길 일이에요.'
    }
  ];

  /* =========================================================
     2. 샘플 계약서 (실명·실연락처 없음)
     ========================================================= */
  var SAMPLES = {
    labor: [
      {
        id: 'labor-risk', tone: 'risk', name: '위험 조항이 많은 알바 계약서',
        text: [
          '근로계약서',
          '',
          '(주)오오커머스(이하 "회사")와 근로자 A(이하 "근로자")는 다음과 같이 근로계약을 체결한다.',
          '',
          '제1조 (업무) 근로자는 회사의 물류센터에서 상품 포장 업무를 담당한다.',
          '제2조 (임금) 월 급여는 2,300,000원으로 하며, 월 급여에는 모든 수당이 포함된 것으로 한다. 급여는 매월 25일에 지급한다.',
          '제3조 (근무시간) 근무시간은 회사가 정하는 바에 따른다.',
          '제4조 (수당) 근로자는 연장·야간·휴일 근로수당을 청구하지 않는다.',
          '제5조 (손해배상) 근로자의 귀책으로 회사에 손해가 발생한 경우 급여에서 손해액을 공제한다.',
          '제6조 (교육비) 입사 후 3개월 이내에 퇴사하는 경우 채용 교육비 300,000원을 반환한다.',
          '제7조 (위약금) 계약을 위반한 경우 위약금 1,000,000원을 지급한다.',
          '제8조 (비밀유지) 근로자는 회사의 영업비밀을 외부에 누설하지 않는다.'
        ].join('\n')
      },
      {
        id: 'labor-safe', tone: 'safe', name: '정상 표준 알바 계약서',
        text: [
          '표준근로계약서',
          '',
          '(주)오오커머스(이하 "회사")와 근로자 B(이하 "근로자")는 다음과 같이 근로계약을 체결한다.',
          '',
          '제1조 (계약기간) 2027년 1월 1일부터 2027년 12월 31일까지로 한다.',
          '제2조 (업무) 근로자는 고객 상담 업무를 담당한다.',
          '제3조 (근무장소) 서울특별시 OO구 OO로 1, 3층',
          '제4조 (근무시간) 1일 8시간, 1주 40시간(월~금 09:00~18:00)으로 한다. 1일 8시간 근무 시 휴게시간 1시간을 근무시간 중에 준다.',
          '제5조 (임금) 시급 12,000원, 월 기본급 2,090,000원으로 한다. 주휴수당은 주 15시간 이상 근무 시 별도로 지급한다.',
          '제6조 (지급일) 임금은 매월 10일에 근로자 명의 계좌로 지급한다.',
          '제7조 (연차) 근로자는 근로기준법에 따른 연차 유급휴가를 사용할 수 있다.',
          '제8조 (4대보험) 회사는 근로자를 국민연금·건강보험·고용보험·산업재해보상보험에 가입한다.',
          '제9조 (수습) 수습기간은 두지 않는다.',
          '제10조 (교부) 본 계약서는 서면으로 작성하여 회사와 근로자가 각 1통씩 보관한다.',
          '제11조 (기타) 본 계약에 정하지 않은 사항은 근로기준법 등 관계 법령에 따른다.',
          '특약사항: 회사는 근로자의 연장·야간·휴일 근로수당을 포기하게 하지 않는다.'
        ].join('\n')
      }
    ],
    estate: [
      {
        id: 'estate-risk', tone: 'risk', name: '위험 조항이 많은 임대차 계약서',
        text: [
          '부동산 임대차계약서',
          '',
          '임대인: (주)오오개발   임차인: 세입자 A',
          '',
          '제1조 (목적물) 서울특별시 OO구 OO로 12, 2층 전용면적 45㎡',
          '제2조 (계약기간) 2027년 1월 1일부터 2028년 1월 1일까지로 한다.',
          '제3조 (보증금) 보증금은 5,000만 원으로 하고 월세는 60만 원으로 한다. 월세는 매월 5일에 납부한다.',
          '제4조 (출입) 임대인은 언제든지 사전 통보 없이 임차인의 주거에 출입할 수 있다.',
          '제5조 (수선) 임차인은 모든 수선을 임차인의 부담으로 한다.',
          '제6조 (해지) 임대인은 임차인의 사정과 관계없이 언제든지 계약을 해지할 수 있으며, 이 경우 보증금을 몰취한다.',
          '제7조 (권리) 임차인은 본 계약과 관련한 일체의 권리를 포기한다.',
          '제8조 (관리비) 관리비는 임대인이 정한다.',
          '제9조 (반환) 임차인은 계약 만료 시 즉시 명도하고, 원상회복 후 보증금을 반환받는다.',
          '특약사항: 보증금 3,000만 원, 월세 70만 원으로 한다. 관리비는 별도 정산한다.'
        ].join('\n')
      },
      {
        id: 'estate-safe', tone: 'safe', name: '정상 표준 임대차 계약서',
        text: [
          '주택 임대차 표준계약서',
          '',
          '임대인: (주)오오개발   임차인: 세입자 B',
          '',
          '제1조 (목적물) 서울특별시 OO구 OO로 45, 101동 502호 (전용면적 59㎡)',
          '제2조 (계약기간) 2027년 1월 1일부터 2028년 12월 31일까지 (24개월)',
          '제3조 (보증금과 차임) 보증금 10,000,000원, 월 차임 500,000원으로 하며, 차임은 매월 25일에 납부한다.',
          '제4조 (관리비) 관리비는 매월 80,000원으로 하고, 실제 사용량이 달라지면 정산서를 주고 정산한다.',
          '제5조 (수선) 구조·설비의 주요 수선은 임대인이 부담하고, 임차인은 통상적인 손모를 제외한 고의·과실로 인한 파손만 배상한다.',
          '제6조 (원상회복) 임차인은 퇴거 시 원상회복하되, 통상의 사용에 따른 마모(통상 손모)는 제외한다.',
          '제7조 (반환) 임대인은 임차인이 명도한 날 보증금을 반환하며, 미납 차임·관리비는 정산 후 반환한다.',
          '제8조 (해지·갱신) 임차인이 계약을 해지하려면 1개월 전에 서면으로 통지한다. 계약이 끝나기 전 아무도 이의하지 않으면 같은 조건으로 갱신된다.',
          '제9조 (출입) 임대인은 긴급한 누수·화재 등이 아니면 임차인의 사전 동의를 받은 뒤 출입한다.',
          '제10조 (기타) 이 계약에 없는 사항은 주택임대차보호법과 민법에 따른다.'
        ].join('\n')
      }
    ],
    freelance: [
      {
        id: 'free-risk', tone: 'risk', name: '위험 조항이 많은 외주 계약서',
        text: [
          '용역계약서(외주)',
          '',
          '발주처: (주)오오에이전시   수급인: 프리랜서 A',
          '',
          '제1조 (용역 내용) 수급인은 브랜드 로고 디자인과 상세페이지 시안을 제작한다.',
          '제2조 (대금) 용역 대금은 3,000,000원으로 하며, 결과물에 대한 저작권 등 모든 권리는 발주처에 귀속된다.',
          '제3조 (검수) 발주처는 검수 기한 없이 결과물을 확인하고, 수정을 무제한으로 요청할 수 있다.',
          '제4조 (환불) 발주처가 결과물이 마음에 들지 않는 경우 전액 환불한다.',
          '제5조 (해지) 발주처는 언제든지 계약을 해지할 수 있으며, 이 경우 대금을 지급하지 않는다.',
          '제6조 (지연) 수급인의 사정에 따른 지연은 물론 불가항력에 의한 지연도 수급인의 책임으로 한다.',
          '제7조 (책임) 제3자의 저작물 사용에 따른 모든 책임은 수급인이 부담한다.'
        ].join('\n')
      },
      {
        id: 'free-safe', tone: 'safe', name: '정상 표준 외주 계약서',
        text: [
          '외주 용역 표준계약서',
          '',
          '발주처: (주)오오에이전시   수급인: 프리랜서 B',
          '',
          '제1조 (업무 범위) 수급인은 로고 디자인 1종, 응용 시안 2종을 제작해 납품한다.',
          '제2조 (대금) 총 용역 대금 3,000,000원(부가세 별도)으로 하며, 착수금 1,000,000원, 잔금 2,000,000원으로 나누어 지급한다.',
          '제3조 (지급일) 발주처는 검수 완료 후 7일 이내에 세금계산서 발행일 기준으로 지급한다.',
          '제4조 (검수) 발주처는 결과물을 받은 날부터 5일 이내에 검수하고, 기간 안에 이의를 말하지 않으면 승인된 것으로 본다.',
          '제5조 (수정) 수정은 2회까지 무상으로 하며, 그 이후는 별도 협의한다.',
          '제6조 (저작권) 최종 대금을 받은 뒤 결과물의 저작재산권을 발주처에 양도한다. 다만 수급인은 포트폴리오로 사용할 수 있다.',
          '제7조 (중도해지) 발주처가 중도에 계약을 해지하는 경우 수급인은 완료한 부분에 대한 기성 대금을 청구할 수 있다.',
          '제8조 (제3자) 수급인은 사용한 폰트·이미지의 라이선스를 확인하고, 발주처가 제공한 자료에 대해서는 발주처가 책임진다.',
          '제9조 (불가항력) 천재지변 등 불가항력으로 인한 지연은 양쪽 모두 책임지지 않는다.',
          '제10조 (기타) 이 계약에 없는 사항은 민법과 저작권법에 따른다.'
        ].join('\n')
      }
    ]
  };

  /* =========================================================
     3. 분석 엔진
     ========================================================= */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function hasAny(text, list) {
    for (var i = 0; i < list.length; i++) {
      var re = new RegExp(list[i].source, list[i].flags.replace(/g/g, ''));
      if (re.test(text)) return true;
    }
    return false;
  }

  /* "포기하지 않는다", "무제한이 아니다" 처럼 뒤에 부정 표현이 붙으면 오탐으로 봅니다. */
  function isNegated(text, start, len) {
    var after = text.slice(start + len, start + len + 24);
    if (!after) return false;
    if (/^(하게\s*|하지\s*|지\s*)?(않|아니)/.test(after)) return true;
    return /(않는다|않습니다|않으며|않고|않게|않도록|않는|아니다|아니라|아님)/.test(after);
  }

  function sentenceAt(text, start) {
    var a = start, b = start;
    var stop = /[.\n。!?]/;
    while (a > 0 && !stop.test(text.charAt(a - 1)) && start - a < 140) a--;
    while (b < text.length && !stop.test(text.charAt(b)) && b - start < 200) b++;
    if (text.charAt(b) === '.' || text.charAt(b) === '。') b++;
    var s = text.slice(a, b).replace(/^[\s·•\-–—]+/, '').replace(/\s+$/, '');
    if (s.length > 220) s = s.slice(0, 217) + '…';
    return s;
  }

  /* --- 특약 구간 나누기 / 보증금 금액 추출 --- */
  function splitSpecial(text) {
    var m = /(특\s*약\s*사항|특약\s*조항|특약\s*[:：]|\[\s*특약\s*\]|【\s*특약\s*】)/.exec(text);
    if (!m) return null;
    return { at: m.index, body: text.slice(0, m.index), special: text.slice(m.index), specialAt: m.index };
  }

  function moneyIn(seg) {
    var out = [], re = /([0-9][0-9,\.]*)\s*(억)?\s*(만)?\s*원/g, m;
    while ((m = re.exec(seg)) !== null) {
      var num = Number(String(m[1]).replace(/,/g, ''));
      if (!isFinite(num)) continue;
      var v = num;
      if (m[2]) v = v * 100000000;
      if (m[3]) v = v * 10000;
      out.push({ value: v, start: m.index, end: m.index + m[0].length, raw: m[0] });
    }
    return out;
  }

  function depositIn(seg, offset) {
    var re = /보증금[^.\n]{0,20}/g, m;
    while ((m = re.exec(seg)) !== null) {
      var money = moneyIn(m[0]);
      if (money.length) {
        var mm = money[0];
        return { value: mm.value, start: offset + m.index + mm.start, end: offset + m.index + mm.end, raw: mm.raw };
      }
    }
    return null;
  }

  function won(v) {
    var nf = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
    if (v >= 100000000) {
      var eok = v / 100000000;
      return (eok % 1 === 0 ? nf(eok) : eok.toFixed(1)) + '억 원';
    }
    if (v >= 10000) {
      var man = v / 10000;
      return (man % 1 === 0 ? nf(man) : nf(Math.round(man))) + '만 원';
    }
    return nf(v) + '원';
  }

  function CSAnalyze(rawText, cat) {
    var text = String(rawText || '').replace(/\r\n?/g, '\n');
    if (text.length > MAX_LEN) text = text.slice(0, MAX_LEN);

    var res = {
      text: text, cat: cat, items: [], marks: [], note: '',
      counts: { high: 0, warn: 0, missing: 0, check: 0, recheck: 0 },
      legalRef: false, date: RULE_VERSION, short: false
    };
    if (text.replace(/\s/g, '').length < 40) { res.short = true; return res; }

    res.legalRef = /(근로기준법|주택임대차보호법|민법|저작권법|관계\s*법령|관련\s*법령)[^.\n]{0,30}(따른다|의한다|준용|의함|규정)/.test(text);
    if (res.legalRef) res.note = '계약서에 "관계 법령에 따른다"는 문구가 있어, 빠진 항목은 누락으로 단정하지 않고 확인 필요로 표시했어요.';

    var rules = [], i;
    for (i = 0; i < RULES.length; i++) if (RULES[i].cat === cat) rules.push(RULES[i]);

    rules.forEach(function (r) {
      /* 1) 누락 점검 */
      if (r.kind === 'missing') {
        if (r.when && !hasAny(text, r.when)) return;
        if (hasAny(text, r.need)) return;
        res.items.push({
          id: r.id, kind: 'missing', type: 'missing',
          sev: res.legalRef ? 'warn' : r.sev,
          downgraded: !!res.legalRef,
          conf: r.conf, title: r.title, why: r.why, q: r.q, fix: r.fix,
          note: res.legalRef ? '관계 법령을 따른다고 되어 있어 "누락"이 아니라 "확인 필요"로 표시했어요.' : (r.note || ''),
          quote: '', start: -1
        });
        return;
      }

      /* 2) 재확인 안내 */
      if (r.kind === 'recheck') {
        if (!hasAny(text, r.when)) return;
        res.items.push({
          id: r.id, kind: 'recheck', type: 'recheck', sev: 'warn', conf: r.conf,
          title: r.title, why: r.why, q: r.q, fix: r.fix, note: r.note || '',
          quote: '', start: -1
        });
        return;
      }

      /* 3) 조건부 상충 점검 (검수 기준 등) */
      if (r.kind === 'conflict' && r.when) {
        if (!hasAny(text, r.when) || hasAny(text, r.need)) return;
        res.items.push({
          id: r.id, kind: 'conflict', type: 'conflict', sev: r.sev, conf: r.conf,
          title: r.title, why: r.why, q: r.q, fix: r.fix, note: r.note || '',
          quote: '', start: -1
        });
        return;
      }

      /* 4) 문장 대조 점검 (커스텀) */
      if (typeof r.check === 'function') {
        var out = r.check(text);
        if (!out) return;
        var item = {
          id: r.id, kind: 'conflict', type: r.type, sev: r.sev, conf: r.conf,
          title: r.title, why: r.why, q: r.q, fix: r.fix, note: r.note || '',
          quote: '', start: -1
        };
        if (out.a && out.b) {
          item.quote = '본문: 보증금 ' + won(out.a.value) + ' / 특약: 보증금 ' + won(out.b.value);
          item.start = out.a.start;
          res.marks.push({ start: out.a.start, end: out.a.end, sev: r.sev, id: r.id });
          res.marks.push({ start: out.b.start, end: out.b.end, sev: r.sev, id: r.id });
        } else {
          item.quote = '';
        }
        res.items.push(item);
        return;
      }

      /* 5) 패턴 대조 점검 */
      var found = [];
      r.re.forEach(function (re) {
        var g = new RegExp(re.source, 'g');
        var m;
        while ((m = g.exec(text)) !== null) {
          if (m[0].length < 2) { g.lastIndex++; continue; }
          if (text.charAt(m.index - 1) === '(' && text.charAt(m.index + m[0].length) === ')') continue;
          if (r.neg !== false && isNegated(text, m.index, m[0].length)) continue;
          found.push({ start: m.index, end: m.index + m[0].length });
          if (found.length >= 4) break;
        }
      });
      if (!found.length) return;

      found.sort(function (a, b) { return a.start - b.start; });
      res.items.push({
        id: r.id, kind: 'signal', type: r.type, sev: r.sev, conf: r.conf,
        title: r.title, why: r.why, q: r.q, fix: r.fix, note: r.note || '',
        quote: sentenceAt(text, found[0].start), start: found[0].start
      });
      found.forEach(function (f) {
        res.marks.push({ start: f.start, end: f.end, sev: r.sev, id: r.id });
      });
    });

    /* 정렬: 높음 → 주의 → 누락/확인 → 재확인, 같은 순위에서는 원문 순서 */
    function rank(it) {
      if (it.kind === 'recheck') return 3;
      if (it.kind === 'missing') return 2;
      return it.sev === 'high' ? 0 : 1;
    }
    res.items.sort(function (a, b) {
      var d = rank(a) - rank(b);
      if (d) return d;
      var pa = a.start < 0 ? 900000 : a.start;
      var pb = b.start < 0 ? 900000 : b.start;
      return pa - pb;
    });

    res.items.forEach(function (it) {
      if (it.kind === 'recheck') { res.counts.recheck++; return; }
      if (it.kind === 'missing') { if (it.downgraded) res.counts.check++; else res.counts.missing++; return; }
      if (it.sev === 'high') res.counts.high++; else res.counts.warn++;
    });

    res.marks = mergeMarks(res.marks);
    return res;
  }

  function mergeMarks(marks) {
    marks.sort(function (a, b) { return a.start - b.start || b.end - a.end; });
    var out = [];
    marks.forEach(function (m) {
      var last = out[out.length - 1];
      if (last && m.start <= last.end) {
        last.end = Math.max(last.end, m.end);
        if (m.sev === 'high') last.sev = 'high';
      } else {
        out.push({ start: m.start, end: m.end, sev: m.sev, id: m.id });
      }
    });
    return out;
  }

  function CSHighlight(text, marks) {
    if (!marks || !marks.length) return esc(text).replace(/\n/g, '<br>');
    var out = '', pos = 0;
    marks.forEach(function (m) {
      if (m.start < pos) return;
      out += esc(text.slice(pos, m.start)).replace(/\n/g, '<br>');
      out += '<mark class="cs-mk ' + (m.sev === 'high' ? 'h' : 'w') + '" data-rule="' + m.id + '" role="button" tabindex="0">' +
        esc(text.slice(m.start, m.end)).replace(/\n/g, ' ') + '</mark>';
      pos = m.end;
    });
    out += esc(text.slice(pos)).replace(/\n/g, '<br>');
    return out;
  }

  /* =========================================================
     4. 화면
     ========================================================= */
  function initUI() {
    var $ = function (id) { return document.getElementById(id); };
    var el = {
      tabs: $('csTabs'), samples: $('csSamples'), ta: $('csText'), count: $('csCount'),
      scan: $('csScan'), clear: $('csClear'), sum: $('csSum'), lights: $('csLights'),
      verdict: $('csVerdict'), sumKey: $('csSumKey'), footnote: $('csFootnote'),
      hiBox: $('csHiBox'), hi: $('csHi'), hiBtn: $('csHiToggle'), list: $('csList'),
      empty: $('csEmpty'), allWrap: $('csAllWrap'), copyAll: $('csCopyAll'),
      bar: $('csBar'), barTx: $('csBarTx'), barBtn: $('csBarCopy'), note: $('csNote')
    };
    if (!el.ta) return;

    var state = { cat: 'labor', res: null, lastIndex: 0 };

    function toast(msg) {
      if (window.MT && window.MT.toast) { window.MT.toast(msg); return; }
      var t = $('csToast');
      if (!t) return;
      t.textContent = msg;
      t.classList.add('on');
      clearTimeout(t._t);
      t._t = setTimeout(function () { t.classList.remove('on'); }, 2400);
    }

    function copy(text, msg) {
      if (window.MT && window.MT.copy) { window.MT.copy(text, msg); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(text);
    }

    /* ---- 탭 ---- */
    function renderTabs() {
      el.tabs.innerHTML = '';
      CATS.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-tab';
        b.setAttribute('data-cat', c.id);
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-pressed', String(c.id === state.cat));
        b.innerHTML = '<b>' + esc(c.name) + '</b><span>' + esc(c.sub) + '</span>';
        b.addEventListener('click', function () {
          if (state.cat === c.id) return;
          state.cat = c.id;
          renderTabs();
          renderSamples();
          resetResults();
          el.ta.placeholder = placeholderFor(c.id);
          el.ta.focus();
        });
        el.tabs.appendChild(b);
      });
    }

    function placeholderFor(cat) {
      if (cat === 'estate') return '임대차 계약서 내용을 붙여넣으세요. (예: 제3조 (보증금) 보증금은 5,000만 원으로…)';
      if (cat === 'freelance') return '외주·용역 계약서 내용을 붙여넣으세요. (예: 제3조 (검수) 발주처는 검수 기한 없이…)';
      return '알바·근로 계약서 내용을 붙여넣으세요. (예: 제4조 (수당) 근로자는 연장근로수당을 청구하지 않는다.)';
    }

    /* ---- 샘플 ---- */
    function renderSamples() {
      el.samples.innerHTML = '';
      var list = SAMPLES[state.cat] || [];
      var cap = document.createElement('span');
      cap.className = 'cs-sample-cap';
      cap.textContent = '샘플로 먼저 해 보기';
      el.samples.appendChild(cap);
      list.forEach(function (s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-sample ' + (s.tone === 'risk' ? 'risk' : 'safe');
        b.innerHTML = (s.tone === 'risk' ? '⚠ ' : '✓ ') + esc(s.name);
        b.addEventListener('click', function () {
          el.ta.value = s.text;
          updateCount();
          runScan(true);
        });
        el.samples.appendChild(b);
      });
    }

    function updateCount() {
      var n = el.ta.value.length;
      el.count.textContent = n.toLocaleString('ko-KR') + '자';
      el.count.classList.toggle('over', n >= MAX_LEN);
    }

    function resetResults() {
      state.res = null;
      el.sum.hidden = true;
      el.hiBox.hidden = true;
      el.list.innerHTML = '';
      el.allWrap.hidden = true;
      el.empty.hidden = false;
      if (el.bar) el.bar.hidden = true;
      el.note.hidden = true;
    }

    /* ---- 점검 실행 ---- */
    function runScan(fromSample) {
      var text = el.ta.value;
      if (text.replace(/\s/g, '').length < 40) {
        toast('계약서 내용을 40자 이상 붙여넣어 주세요.');
        el.ta.focus();
        return;
      }
      var res = CSAnalyze(text, state.cat);
      state.res = res;
      renderSummary(res);
      renderHighlight(res);
      renderList(res);
      el.empty.hidden = true;
      el.allWrap.hidden = false;
      if (el.note) { el.note.textContent = res.note || ''; el.note.hidden = !res.note; }

      if (window.HT && window.HT.toolCalc) window.HT.toolCalc('contract-scanner');
      if (window.HT && window.HT.event) {
        window.HT.event('contract_scan', {
          tool: 'contract-scanner', category: state.cat,
          high: res.counts.high, warn: res.counts.warn,
          missing: res.counts.missing, check: res.counts.check
        });
      }

      if (fromSample && window.innerWidth < 960) {
        el.sum.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    /* ---- 종합 요약 ---- */
    function renderSummary(res) {
      var c = res.counts;
      el.sum.hidden = false;
      var total = c.high + c.warn + c.missing + c.check;
      el.sumKey.textContent = res.cat === 'estate' ? '부동산·임대차 점검 결과' : res.cat === 'freelance' ? '프리랜서·외주 점검 결과' : '알바·근로 점검 결과';

      var verdict;
      if (c.high > 0) verdict = '그대로 서명하기 전에 ' + total + '가지는 꼭 확인하세요.';
      else if (total > 0) verdict = '크게 위험한 조항은 없어요. ' + total + '가지만 확인하면 됩니다.';
      else verdict = '걸리는 조항을 찾지 못했어요. 아래 재확인 항목만 보세요.';
      el.verdict.textContent = verdict;

      el.sum.classList.remove('lv-high', 'lv-warn', 'lv-ok');
      el.sum.classList.add(c.high > 0 ? 'lv-high' : (c.warn + c.missing + c.check > 0 ? 'lv-warn' : 'lv-ok'));

      var items = [
        { k: 'high', n: c.high, label: '높음', sub: '꼭 물어보세요' },
        { k: 'warn', n: c.warn, label: '주의', sub: '한 번 짚고 가요' },
        { k: 'missing', n: c.missing + c.check, label: c.check ? '누락·확인' : '필수 누락', sub: '빠진 항목' }
      ];
      if (c.recheck) items.push({ k: 'recheck', n: c.recheck, label: '재확인', sub: '금액·제도' });
      el.lights.className = 'cs-lights' + (items.length === 4 ? ' n4' : ' n3');
      el.lights.innerHTML = items.map(function (it) {
        return '<li class="cs-light ' + it.k + (it.n ? '' : ' zero') + '">' +
          '<b>' + it.n + '</b><span>' + it.label + '</span><em>' + it.sub + '</em></li>';
      }).join('');

      var foot = [];
      if (c.check) foot.push('확인 필요 ' + c.check + '건은 "관계 법령에 따른다"는 문구가 있어 누락으로 단정하지 않았어요.');
      if (c.recheck) foot.push('재확인 ' + c.recheck + '건은 금액·제도가 바뀌는 항목이라 직접 확인이 필요해요.');
      el.footnote.innerHTML = foot.map(esc).join(' ');
      el.footnote.hidden = foot.length === 0;

      if (el.bar) {
        el.bar.hidden = false;
        el.barTx.innerHTML = '<b>높음 ' + c.high + ' · 주의 ' + c.warn + ' · 누락 ' + (c.missing + c.check) + '</b><span>점검 결과를 복사해 두세요</span>';
      }
    }

    /* ---- 원문 하이라이트 ---- */
    function renderHighlight(res) {
      if (res.marks.length) {
        el.hiBox.hidden = false;
        el.hi.innerHTML = CSHighlight(res.text, res.marks);
        el.hiBox.classList.remove('is-hidden');
      } else {
        el.hiBox.hidden = true;
      }
    }

    /* ---- 항목 카드 ---- */
    function renderList(res) {
      el.list.innerHTML = '';
      if (!res.items.length) {
        el.list.innerHTML = '<div class="cs-clean">' +
          '<b>규칙에 걸린 조항이 없어요.</b>' +
          '<p>그래도 계약은 서면으로 남기고, 구두 약속은 특약에 적어 두세요. 규칙에 없는 조항은 못 잡아요.</p>' +
          '</div>';
        return;
      }
      res.items.forEach(function (it, idx) {
        var card = document.createElement('article');
        card.className = 'cs-item sev-' + (it.sev === 'high' ? 'high' : 'warn') + ' kind-' + it.kind;
        card.id = 'c-' + it.id;
        card.tabIndex = -1;

        var sevLabel = it.sev === 'high' ? '높음' : '주의';
        if (it.kind === 'missing') sevLabel = it.downgraded ? '확인 필요' : '누락';
        if (it.kind === 'recheck') sevLabel = '재확인';
        var typeLabel = TYPE_LABEL[it.type] || '점검';

        var h = '';
        h += '<div class="cs-item-head">';
        h += '<span class="cs-item-no">' + (idx + 1) + '</span>';
        h += '<h3 class="cs-item-title">' + esc(it.title) + '</h3>';
        h += '<span class="cs-chip chip-' + (it.sev === 'high' ? 'h' : 'w') + '">' + sevLabel + '</span>';
        h += '</div>';
        h += '<div class="cs-item-tags"><span class="cs-tag">' + typeLabel + '</span>';
        if (it.kind === 'signal' || it.kind === 'conflict') {
          h += '<span class="cs-conf">일치 강도 ' + Math.round(it.conf * 100) + '%</span>';
        }
        h += '</div>';
        if (it.quote) h += '<blockquote class="cs-quote">' + esc(it.quote) + '</blockquote>';
        h += '<div class="cs-sec"><b>왜 확인할까요</b><p>' + esc(it.why) + '</p></div>';
        h += '<div class="cs-ask"><b>이렇게 물어보세요</b><p>' + esc(it.q) + '</p></div>';
        if (it.note) h += '<p class="cs-note">' + esc(it.note) + '</p>';
        h += '<button type="button" class="cs-fix" data-idx="' + idx + '">수정 요청 멘트 복사</button>';
        card.innerHTML = h;

        card.querySelector('.cs-fix').addEventListener('click', function (e) {
          var t = res.items[Number(e.currentTarget.getAttribute('data-idx'))];
          copy(t.fix, '수정 요청 멘트를 복사했어요.');
          if (window.HT && window.HT.event) window.HT.event('cs_fix_copy', { tool: 'contract-scanner', rule: t.id });
        });

        el.list.appendChild(card);
      });
    }

    /* ---- 전체 복사 ---- */
    function buildAll() {
      var res = state.res;
      if (!res) return '';
      var catName = (CATS.filter(function (c) { return c.id === state.cat; })[0] || {}).name || '';
      var L = [];
      L.push('[하루툴 계약서 점검 요약]');
      L.push('계약 유형: ' + catName + ' · 점검일 ' + res.date);
      L.push('높음 ' + res.counts.high + '건 · 주의 ' + res.counts.warn + '건 · 누락 ' + (res.counts.missing + res.counts.check) + '건 · 재확인 ' + res.counts.recheck + '건');
      L.push('');
      res.items.forEach(function (it, i) {
        var sev = it.sev === 'high' ? '높음' : (it.kind === 'missing' && it.downgraded ? '확인 필요' : it.kind === 'missing' ? '누락' : it.kind === 'recheck' ? '재확인' : '주의');
        L.push((i + 1) + '. [' + sev + '] ' + it.title);
        if (it.quote) L.push('   원문: "' + it.quote + '"');
        L.push('   확인 질문: ' + it.q);
        L.push('   수정 요청: ' + it.fix);
        L.push('');
      });
      L.push('※ 이 결과는 점검 후보 안내이며 법률 자문이나 위법 확정이 아닙니다. 계약 원문과 현행법을 확인하세요.');
      return L.join('\n');
    }

    /* ---- 이벤트 ---- */
    el.ta.addEventListener('input', updateCount);
    el.ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); runScan(false); }
    });
    el.scan.addEventListener('click', function () { runScan(false); });
    el.clear.addEventListener('click', function () {
      el.ta.value = '';
      updateCount();
      resetResults();
      el.ta.focus();
    });
    el.copyAll.addEventListener('click', function () {
      copy(buildAll(), '전체 점검 요약을 복사했어요.');
    });
    if (el.barBtn) el.barBtn.addEventListener('click', function () {
      copy(buildAll(), '전체 점검 요약을 복사했어요.');
    });
    if (el.hiBtn) el.hiBtn.addEventListener('click', function () {
      var hidden = el.hiBox.classList.toggle('is-hidden');
      el.hiBtn.setAttribute('aria-expanded', String(!hidden));
      el.hiBtn.textContent = hidden ? '펼쳐 보기' : '접기';
    });
    el.hi.addEventListener('click', function (e) {
      var mk = e.target.closest ? e.target.closest('.cs-mk') : null;
      if (mk) gotoRule(mk.getAttribute('data-rule'));
    });
    el.hi.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var mk = e.target.closest ? e.target.closest('.cs-mk') : null;
      if (mk) { e.preventDefault(); gotoRule(mk.getAttribute('data-rule')); }
    });

    function gotoRule(id) {
      var card = document.getElementById('c-' + id);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.remove('flash');
      void card.offsetWidth;
      card.classList.add('flash');
      card.focus({ preventScroll: true });
    }

    /* ---- 시작 ---- */
    renderTabs();
    renderSamples();
    el.ta.placeholder = placeholderFor(state.cat);
    updateCount();
    resetResults();
  }

  /* =========================================================
     5. 내보내기
     ========================================================= */
  var API = { CSDATA: { CATS: CATS, RULES: RULES, SAMPLES: SAMPLES, MAX_LEN: MAX_LEN, TYPE_LABEL: TYPE_LABEL }, CSAnalyze: CSAnalyze, CSHighlight: CSHighlight, version: RULE_VERSION };

  if (typeof module === 'object' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    window.CSDATA = API.CSDATA;
    window.CSAnalyze = CSAnalyze;
    window.CSHighlight = CSHighlight;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
    else initUI();
  }
})();

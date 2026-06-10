const launchRules = [
  ['Pagamento', '1.1 Compras', '1.1.1 Mercadorias', 'Pagamento de compra de mercadorias'],
  ['Pagamento', '1.1 Compras', '1.1.2 Matéria-prima', 'Pagamento de matéria-prima'],
  ['Pagamento', '1.1 Compras', '1.1.3 Material de Limpeza', 'Pagamento de material de limpeza'],
  ['Pagamento', '1.1 Compras', '1.1.4 Consumo Interno', 'Pagamento de consumo interno'],
  ['Pagamento', '1.1 Compras', '1.1.5 Equipamentos', 'Pagamento de equipamentos'],
  ['Pagamento', '1.1 Compras', '1.1.6 Insumos Operacionais', 'Pagamento de insumos operacionais'],
  ['Pagamento', '1.1 Compras', '1.1.7 Fornecedores', 'Pagamento a fornecedores'],
  ['Pagamento', '1.2 Despesa com vendas', '1.2.1 Comissões', 'Pagamento de comissões'],
  ['Pagamento', '1.2 Despesa com vendas', '1.2.2 Marketing e Publicidade', 'Pagamento de marketing e publicidade'],
  ['Pagamento', '1.2 Despesa com vendas', '1.2.3 Fretes e Entregas', 'Pagamento de fretes e entregas'],
  ['Recebimento', '2.1 Outras receitas', '2.1.1 Doações - PF', 'Recebimento de doação PF'],
  ['Recebimento', '2.1 Outras receitas', '2.1.2 Doações - PJ', 'Recebimento de doação PJ'],
  ['Recebimento', '2.1 Outras receitas', '2.1.3 Parcerias', 'Recebimento de parceria'],
  ['Recebimento', '2.1 Outras receitas', '2.1.4 Eventos', 'Recebimento de evento'],
  ['Recebimento', '2.1 Outras receitas', '2.1.5 Aplicações', 'Recebimento de aplicação financeira'],
  ['Recebimento', '2.1 Outras receitas', '2.1.6 Venda de ativos', 'Recebimento de venda de ativos'],
  ['Recebimento', '2.1 Outras receitas', '2.1.7 Subvenções', 'Recebimento de subvenção'],
  ['Recebimento', '2.2 Recebimento de empréstimos', '2.2.1 Empréstimo', 'Recebimento de empréstimo'],
  ['Recebimento', '2.3 Vendas', '2.3.1 Produtos', 'Recebimento de venda de produtos'],
  ['Recebimento', '2.3 Vendas', '2.3.2 Serviços', 'Recebimento de venda de serviços'],
].map(([fluxo, categoria, subcategoria, historico]) => ({ fluxo, categoria, subcategoria, historico }));

const STORAGE_KEY = 'contaxflow-launches';
const COMPANY_STORAGE_KEY = 'fuji-finance-company';
const RESET_KEY = 'fuji-finance-launches-reset';
const RESET_VERSION = '2026-06-09-clean-launches';
const DEMO_DATA_KEY = 'fuji-finance-demo-data';
const DEMO_DATA_VERSION = '2026-micro-store-annual-v1';
const HISTORY_MAX_LENGTH = 34;
const DEFAULT_COMPANY = {
  razaoSocial: 'Nova Aurora Servi\u00e7os Ltda.',
  nomeFantasia: 'Nova Aurora Servi\u00e7os',
  cnpj: '18.845.490/0001-30',
  inscricaoEstadual: '',
  inscricaoMunicipal: '',
  endereco: '',
  email: '',
  filiais: [],
  responsaveis: [],
};

function loadCompanyData() {
  try {
    const stored = JSON.parse(localStorage.getItem(COMPANY_STORAGE_KEY) || 'null');
    return stored ? { ...DEFAULT_COMPANY, ...stored } : structuredClone(DEFAULT_COMPANY);
  } catch {
    return structuredClone(DEFAULT_COMPANY);
  }
}

function decodeLegacyText(value) {
  if (typeof value !== 'string') return value;
  const tokenPattern = /[A-Za-z0-9\u0080-\u00ffº°]+(?:[\u00c3\u00c2][A-Za-z0-9\u0080-\u00ffº°]*)+/g;
  let output = value.replace(tokenPattern, (token) => {
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(Uint8Array.from([...token].map((char) => char.charCodeAt(0) & 0xff)));
    return decoded.includes('\uFFFD') ? token : decoded;
  });
  [
    [[0x00c3, 0x2021], 'Ç'],
    [[0x00c3, 0x00a7], 'ç'],
    [[0x00c3, 0x201c], 'Ó'],
    [[0x00c3, 0x201d], 'Ô'],
    [[0x00c3, 0x2022], 'Õ'],
    [[0x00c3, 0x008d], 'Í'],
    [[0x00c3, 0x0081], 'Á'],
    [[0x00c3, 0x2030], 'É'],
    [[0x00c3, 0x0160], 'Ê'],
    [[0x00c3, 0x0161], 'Ú'],
    [[0x00c2, 0x00b0], '°'],
    [[0x00c2, 0x00ba], 'º'],
  ].forEach(([codes, good]) => {
    const bad = String.fromCharCode(...codes);
    output = output.split(bad).join(good);
  });
  return output;
}

function normalizeLegacyValue(value) {
  if (Array.isArray(value)) return value.map(normalizeLegacyValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeLegacyValue(item)]));
  }
  return decodeLegacyText(value);
}

function loadLaunches() {
  try {
    const launches = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const normalized = normalizeLegacyValue(launches);
    if (JSON.stringify(launches) !== JSON.stringify(normalized)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    }
    return normalized;
  } catch {
    return [];
  }
}

function createSeededRandom(seed = 2026) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function createMicroStoreLaunches() {
  const random = createSeededRandom(20260609);
  const launches = [];
  let sequence = 44;
  const moneyValue = (minimum, maximum) => Math.round((minimum + random() * (maximum - minimum)) * 100) / 100;
  const chooseAccount = (bankChance = 0.48) => (random() < bankChance ? 'Banco' : 'Caixa');
  const isoDate = (date) => [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
  const add = ({ date, fluxo, categoria, subcategoria, availableAccount, historico, valor }) => {
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    launches.push({
      id: `demo-${date.getUTCFullYear()}-${String(sequence).padStart(5, '0')}`,
      numero: `LD-${date.getUTCFullYear()}${month}-${String(sequence).padStart(4, '0')}`,
      data: isoDate(date),
      fluxo,
      categoria,
      subcategoria,
      availableAccount,
      historico,
      valor: Math.round(valor * 100) / 100,
    });
    sequence += 1;
  };

  for (let day = new Date(Date.UTC(2026, 0, 1)); day <= new Date(Date.UTC(2026, 11, 31)); day.setUTCDate(day.getUTCDate() + 1)) {
    const date = new Date(day);
    const weekday = date.getUTCDay();
    const dayOfMonth = date.getUTCDate();
    const month = date.getUTCMonth();
    const weekendFactor = weekday === 0 ? 0.58 : weekday === 6 ? 0.82 : 1;
    const seasonalFactor = [0.92, 0.90, 0.98, 1.02, 1.06, 1.00, 1.04, 1.05, 1.02, 1.08, 1.18, 1.42][month];

    add({
      date,
      fluxo: 'Recebimento',
      categoria: '6 Vendas',
      subcategoria: '6.1 Produtos',
      availableAccount: chooseAccount(0.42),
      historico: 'Recebimento de vendas do dia',
      valor: moneyValue(420, 980) * weekendFactor * seasonalFactor,
    });

    if (weekday === 1) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '2 Compras',
        subcategoria: '2.1 Mercadorias',
        availableAccount: chooseAccount(0.75),
        historico: 'Reposição de mercadorias',
        valor: moneyValue(780, 1780) * seasonalFactor,
      });
    }

    if (weekday === 2 && random() < 0.82) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '3 Despesa com vendas',
        subcategoria: '3.3 Fretes e Entregas',
        availableAccount: chooseAccount(0.60),
        historico: 'Pagamento de fretes e entregas',
        valor: moneyValue(65, 230),
      });
    }

    if (weekday === 3 && random() < 0.72) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '2 Compras',
        subcategoria: '2.7 Fornecedores',
        availableAccount: 'Banco',
        historico: 'Pagamento a fornecedores',
        valor: moneyValue(420, 1280),
      });
    }

    if (weekday === 4 && random() < 0.48) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '3 Despesa com vendas',
        subcategoria: '3.2 Marketing e Publicidade',
        availableAccount: 'Banco',
        historico: 'Divulgação da loja',
        valor: moneyValue(80, 340),
      });
    }

    if (weekday === 5) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '3 Despesa com vendas',
        subcategoria: '3.1 Comissões',
        availableAccount: chooseAccount(0.55),
        historico: 'Pagamento de comissões',
        valor: moneyValue(95, 280),
      });
    }

    if (dayOfMonth === 5) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '2 Compras',
        subcategoria: '2.3 Material de Limpeza',
        availableAccount: chooseAccount(0.35),
        historico: 'Compra de material de limpeza',
        valor: moneyValue(75, 190),
      });
    }

    if (dayOfMonth === 12) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '2 Compras',
        subcategoria: '2.6 Insumos Operacionais',
        availableAccount: 'Banco',
        historico: 'Compra de insumos operacionais',
        valor: moneyValue(150, 420),
      });
    }

    if (dayOfMonth === 20 && month % 3 === 0) {
      add({
        date,
        fluxo: 'Pagamento',
        categoria: '2 Compras',
        subcategoria: '2.5 Equipamentos',
        availableAccount: 'Banco',
        historico: 'Compra de equipamentos',
        valor: moneyValue(480, 1450),
      });
    }

    if (dayOfMonth === 25 && random() < 0.45) {
      add({
        date,
        fluxo: 'Recebimento',
        categoria: '4 Outras receitas',
        subcategoria: '4.3 Parcerias',
        availableAccount: 'Banco',
        historico: 'Recebimento de parceria local',
        valor: moneyValue(180, 520),
      });
    }
  }

  return launches;
}

if (localStorage.getItem(RESET_KEY) !== RESET_VERSION) {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.setItem(RESET_KEY, RESET_VERSION);
}

if (localStorage.getItem(DEMO_DATA_KEY) !== DEMO_DATA_VERSION) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createMicroStoreLaunches()));
  localStorage.setItem(DEMO_DATA_KEY, DEMO_DATA_VERSION);
}

const state = {
  activeView: 'lancamento',
  entry: { data: '', fluxo: '', rule: null, availableAccount: '', valor: '', historico: '' },
  launches: loadLaunches(),
  dashboardStart: '',
  dashboardEnd: '',
  dashboardPeriodOpen: false,
  company: loadCompanyData(),
  companySaved: false,
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const unique = (items) => [...new Set(items)];
const fluxoLabel = (fluxo) => fluxo;

const renumber = (value = '') => {
  if (/^1\.1\.\d+\s/.test(value)) return value.replace(/^1\.1\./, '2.');
  if (/^1\.1\s+Compras/i.test(value)) return value.replace(/^1\.1/, '2');
  if (/^1\.2\.\d+\s/.test(value)) return value.replace(/^1\.2\./, '3.');
  if (/^1\.2\s+Despesa/i.test(value)) return value.replace(/^1\.2/, '3');
  if (/^2\.1\.\d+\s/.test(value)) return value.replace(/^2\.1\./, '4.');
  if (/^2\.1\s+Outras/i.test(value)) return value.replace(/^2\.1/, '4');
  if (/^2\.2\.1\s/.test(value)) return value.replace(/^2\.2\./, '5.');
  if (/^2\.2\s+Recebimento/i.test(value)) return value.replace(/^2\.2/, '5');
  if (/^2\.3\.\d+\s/.test(value)) return value.replace(/^2\.3\./, '6.');
  if (/^2\.3\s+Vendas/i.test(value)) return value.replace(/^2\.3/, '6');
  return value;
};

const money = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
const parseMoney = (value) => Number.parseFloat(String(value).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')) || 0;
const moneyInputLabel = (value) => money(parseMoney(value));
const limitHistory = (value = '') => String(value).slice(0, HISTORY_MAX_LENGTH);
const dateLabel = (value) => {
  if (!value) return '';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
};
const launchNumber = (date, index) => {
  const [year = '0000', month = '00'] = date.split('-');
  return `LD-${year}${month}-${String(index + 44).padStart(4, '0')}`;
};
const availableLabel = (account) => (account === 'Banco' ? '1.2 BANCO' : '1.1 CAIXA');
const saveLaunches = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state.launches));
const saveCompanyData = () => localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(state.company));
const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

function buildRows(launches = state.launches) {
  return launches.flatMap((launch) => {
    const payment = launch.fluxo === 'Pagamento';
    return [
      {
        ...launch,
        rowId: `${launch.id}-disponivel`,
        categoriaCode: '1',
        categoriaLabel: 'DISPONÍVEL',
        subcategoriaCode: launch.availableAccount === 'Banco' ? '1.2' : '1.1',
        subcategoriaLabel: availableLabel(launch.availableAccount).replace(/^\d+(\.\d+)?\s*/, ''),
        fluxoLabel: payment ? 'SAÍDA' : 'ENTRADA',
        signedValue: payment ? -launch.valor : launch.valor,
      },
      {
        ...launch,
        rowId: `${launch.id}-conta`,
        categoriaCode: renumber(launch.categoria).match(/^\d+(\.\d+)?/)?.[0] || '',
        categoriaLabel: renumber(launch.categoria).replace(/^\d+(\.\d+)?\s*/, '').toUpperCase(),
        subcategoriaCode: renumber(launch.subcategoria).match(/^\d+(\.\d+)?/)?.[0] || '',
        subcategoriaLabel: renumber(launch.subcategoria).replace(/^\d+(\.\d+)?\s*/, '').toUpperCase(),
        fluxoLabel: payment ? 'ENTRADA' : 'SAÍDA',
        signedValue: payment ? launch.valor : -launch.valor,
      },
    ];
  });
}

function getDownloadSelection(showAlert = true) {
  const start = $('#download-start')?.value || '';
  const end = $('#download-end')?.value || '';
  const category = $('#download-category')?.value || '';
  const subcategory = $('#download-subcategory')?.value || '';
  if (start && end && start > end) {
    if (showAlert) alert('A data inicial não pode ser maior que a data final.');
    return null;
  }

  const launches = state.launches.filter((launch) => {
    if (start && launch.data < start) return false;
    if (end && launch.data > end) return false;
    return true;
  });
  const rows = buildRows(launches).filter((row) => {
    if (category && downloadCategoryKey(row) !== category) return false;
    if (subcategory && downloadSubcategoryKey(row) !== subcategory) return false;
    return true;
  });
  const dates = rows.map((row) => row.data).filter(Boolean).sort();
  const periodStart = start || dates[0] || '';
  const periodEnd = end || dates[dates.length - 1] || periodStart;
  const period = periodStart ? `${dateLabel(periodStart)} a ${dateLabel(periodEnd)}` : '-';

  return { launches, rows, period };
}

const downloadCategoryKey = (row) => `${row.categoriaCode}|${row.categoriaLabel}`;
const downloadSubcategoryKey = (row) => `${row.subcategoriaCode}|${row.subcategoriaLabel}`;
const downloadCategoryLabel = (key) => {
  const [code, label] = key.split('|');
  return `${code}. ${label}`;
};
const downloadSubcategoryLabel = (key) => {
  const [code, label] = key.split('|');
  return `${code} ${label}`;
};

function dateFilteredDownloadRows() {
  const start = $('#download-start')?.value || '';
  const end = $('#download-end')?.value || '';
  const launches = state.launches.filter((launch) => {
    if (start && launch.data < start) return false;
    if (end && launch.data > end) return false;
    return true;
  });
  return buildRows(launches);
}

function renderSelectOptions(select, placeholder, keys, labeler, selected) {
  select.innerHTML = `<option value="">${placeholder}</option>` + keys.map((key) => `<option value="${escapeHtml(key)}">${escapeHtml(labeler(key))}</option>`).join('');
  select.value = keys.includes(selected) ? selected : '';
}

function updateDownloadFilterOptions() {
  const categorySelect = $('#download-category');
  const subcategorySelect = $('#download-subcategory');
  if (!categorySelect || !subcategorySelect) return;

  const selectedCategory = categorySelect.value;
  const selectedSubcategory = subcategorySelect.value;
  const rows = dateFilteredDownloadRows();
  const categoryKeys = unique(rows.map(downloadCategoryKey)).sort((a, b) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
  renderSelectOptions(categorySelect, 'Todas as categorias', categoryKeys, downloadCategoryLabel, selectedCategory);

  const activeCategory = categorySelect.value;
  const subcategoryRows = activeCategory ? rows.filter((row) => downloadCategoryKey(row) === activeCategory) : rows;
  const subcategoryKeys = unique(subcategoryRows.map(downloadSubcategoryKey)).sort((a, b) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
  renderSelectOptions(subcategorySelect, 'Todas as subcategorias', subcategoryKeys, downloadSubcategoryLabel, selectedSubcategory);
}

function switchView(view) {
  const pageMeta = {
    dashboard: { title: 'Dashboard', breadcrumb: 'Financeiro / Dashboard' },
    lancamento: { title: 'Lançamentos', breadcrumb: 'Financeiro / Lançamentos' },
    partidas: { title: 'Partidas dobradas', breadcrumb: 'Financeiro / Contabilidade / Partidas dobradas' },
    relatorio: { title: 'Fluxo de Caixa', breadcrumb: 'Financeiro / Fluxo de Caixa' },
    download: { title: 'Banco de Dados', breadcrumb: 'Financeiro / Exportação / Banco de Dados' },
    configuracoes: { title: 'Configura\u00e7\u00f5es', breadcrumb: 'Sistema / Configura\u00e7\u00f5es' },
  };
  if (!$(`#view-${view}`)) return;
  state.activeView = view;
  document.body.dataset.activeView = view;
  $$('.view').forEach((element) => element.classList.remove('active'));
  $(`#view-${view}`).classList.add('active');
  $$('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  $('#page-title').textContent = pageMeta[view]?.title || 'Fuji Finance';
  $('#breadcrumb').textContent = pageMeta[view]?.breadcrumb || 'Financeiro';
  renderTables();
}

function companyField(label, field, options = {}) {
  const wideClass = options.wide ? ' company-field-wide' : '';
  const mask = options.maskCnpj ? 'maskCnpjField(this); ' : '';
  return `
    <label class="company-field${wideClass}">
      <span>${label}</span>
      <input
        type="${options.type || 'text'}"
        value="${escapeHtml(state.company[field] || '')}"
        placeholder="${options.placeholder || ''}"
        ${options.inputmode ? `inputmode="${options.inputmode}"` : ''}
        oninput="${mask}updateCompanyField('${field}', this.value)"
      />
    </label>`;
}

function renderCompanyBranches() {
  if (!state.company.filiais.length) {
    return '<div class="company-empty-list"><strong>Nenhuma filial cadastrada</strong><span>Adicione unidades para manter a estrutura da empresa organizada.</span></div>';
  }
  return state.company.filiais.map((filial, index) => `
    <div class="company-list-row">
      <label>
        <span>Nome da filial</span>
        <input type="text" value="${escapeHtml(filial.nome || '')}" placeholder="Ex.: Unidade Centro" oninput="updateCompanyListItem('filiais', ${index}, 'nome', this.value)" />
      </label>
      <label>
        <span>CNPJ</span>
        <input type="text" inputmode="numeric" value="${escapeHtml(filial.cnpj || '')}" placeholder="00.000.000/0000-00" oninput="maskCnpjField(this); updateCompanyListItem('filiais', ${index}, 'cnpj', this.value)" />
      </label>
      <button class="company-remove-button" type="button" aria-label="Remover filial" title="Remover filial" onclick="removeCompanyListItem('filiais', ${index})">&times;</button>
    </div>`).join('');
}

function renderCompanyResponsibles() {
  if (!state.company.responsaveis.length) {
    return '<div class="company-empty-list"><strong>Nenhum respons&aacute;vel cadastrado</strong><span>Cadastre os contatos respons&aacute;veis pela empresa.</span></div>';
  }
  return state.company.responsaveis.map((responsavel, index) => `
    <div class="company-list-row company-responsible-row">
      <label>
        <span>Nome</span>
        <input type="text" value="${escapeHtml(responsavel.nome || '')}" placeholder="Nome completo" oninput="updateCompanyListItem('responsaveis', ${index}, 'nome', this.value)" />
      </label>
      <label>
        <span>Cargo ou fun&ccedil;&atilde;o</span>
        <input type="text" value="${escapeHtml(responsavel.cargo || '')}" placeholder="Ex.: Administrador" oninput="updateCompanyListItem('responsaveis', ${index}, 'cargo', this.value)" />
      </label>
      <label>
        <span>Contato</span>
        <input type="text" value="${escapeHtml(responsavel.contato || '')}" placeholder="E-mail ou telefone" oninput="updateCompanyListItem('responsaveis', ${index}, 'contato', this.value)" />
      </label>
      <button class="company-remove-button" type="button" aria-label="Remover respons&aacute;vel" title="Remover respons&aacute;vel" onclick="removeCompanyListItem('responsaveis', ${index})">&times;</button>
    </div>`).join('');
}

function renderCompanySettings() {
  const target = $('#company-settings');
  if (!target) return;
  target.innerHTML = `
    <form class="company-settings-shell" onsubmit="saveCompanySettings(event)">
      <section class="company-settings-intro">
        <div class="company-settings-icon" aria-hidden="true">&#9638;</div>
        <div>
          <p class="section-label">DADOS INSTITUCIONAIS</p>
          <h2>Cadastro da empresa</h2>
          <p>Mantenha os dados legais e institucionais da empresa centralizados.</p>
        </div>
        <span class="company-save-status ${state.companySaved ? 'visible' : ''}">Altera&ccedil;&otilde;es salvas</span>
      </section>

      <section class="company-settings-card">
        <header class="company-card-header">
          <div><span>01</span><div><h3>Dados principais</h3><p>Informa&ccedil;&otilde;es legais e identifica&ccedil;&atilde;o da empresa.</p></div></div>
        </header>
        <div class="company-fields-grid">
          ${companyField('Raz&atilde;o social', 'razaoSocial', { placeholder: 'Nome empresarial completo' })}
          ${companyField('Nome fantasia', 'nomeFantasia', { placeholder: 'Nome utilizado comercialmente' })}
          ${companyField('CNPJ ou CPF', 'cnpj', { placeholder: '00.000.000/0000-00 ou 000.000.000-00', inputmode: 'numeric', maskCnpj: true })}
          ${companyField('Inscri&ccedil;&atilde;o estadual', 'inscricaoEstadual', { placeholder: 'Informe a inscri&ccedil;&atilde;o estadual' })}
          ${companyField('Inscri&ccedil;&atilde;o municipal', 'inscricaoMunicipal', { placeholder: 'Informe a inscri&ccedil;&atilde;o municipal' })}
          ${companyField('E-mail', 'email', { placeholder: 'contato@empresa.com', type: 'email' })}
          ${companyField('Endere&ccedil;o', 'endereco', { placeholder: 'Logradouro, n&uacute;mero, bairro, cidade e UF', wide: true })}
        </div>
      </section>

      <footer class="company-settings-actions">
        <button class="btn-secondary" type="button" onclick="discardCompanySettings()">Descartar altera&ccedil;&otilde;es</button>
        <button class="btn-primary" type="submit">Salvar dados institucionais</button>
      </footer>
    </form>`;
}

function updateCompanyField(field, value) {
  state.company[field] = value;
  markCompanyDirty();
}

function updateCompanyListItem(list, index, field, value) {
  state.company[list][index][field] = value;
  markCompanyDirty();
}

function markCompanyDirty() {
  state.companySaved = false;
  $('.company-save-status')?.classList.remove('visible');
}

function addCompanyListItem(list) {
  if (list === 'filiais') state.company.filiais.push({ nome: '', cnpj: '' });
  if (list === 'responsaveis') state.company.responsaveis.push({ nome: '', cargo: '', contato: '' });
  state.companySaved = false;
  renderCompanySettings();
}

function removeCompanyListItem(list, index) {
  state.company[list].splice(index, 1);
  state.companySaved = false;
  renderCompanySettings();
}

function maskCnpjField(input) {
  const digits = input.value.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    input.value = digits
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
    return;
  }
  input.value = digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function updateActiveCompanySidebar() {
  const companyName = $('.empresa-block strong');
  const companyCnpj = $('.empresa-block span');
  if (companyName) companyName.textContent = state.company.razaoSocial || state.company.nomeFantasia || 'Empresa sem nome';
  if (companyCnpj) companyCnpj.textContent = state.company.cnpj || 'CNPJ n\u00e3o informado';
}

function saveCompanySettings(event) {
  event.preventDefault();
  saveCompanyData();
  state.companySaved = true;
  updateActiveCompanySidebar();
  renderCompanySettings();
}

function discardCompanySettings() {
  state.company = loadCompanyData();
  state.companySaved = false;
  renderCompanySettings();
}

function renderMetrics() {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const totals = state.launches.reduce((acc, launch) => {
    const value = launch.valor || 0;
    const isEntrada = launch.fluxo === 'Recebimento';
    acc.saldo += isEntrada ? value : -value;
    if (launch.data?.startsWith(monthKey)) {
      if (isEntrada) acc.entradas += value;
      else acc.saidas += value;
    }
    return acc;
  }, { saldo: 0, entradas: 0, saidas: 0 });
  totals.resultado = totals.entradas - totals.saidas;
  const map = {
    '#kpi-saldo': totals.saldo,
    '#kpi-entradas': totals.entradas,
    '#kpi-saidas': totals.saidas,
    '#kpi-resultado': totals.resultado,
  };
  Object.entries(map).forEach(([selector, value]) => {
    const element = $(selector);
    if (element) element.textContent = money(value);
  });
}

function populateFluxo() {
  $('#fluxo').innerHTML = '<option value="">Selecione</option>' + unique(launchRules.map((rule) => rule.fluxo)).map((fluxo) => `<option value="${fluxo}">${fluxoLabel(fluxo)}</option>`).join('');
}

function closeMenus() {
  $$('.field-menu').forEach((menu) => menu.classList.remove('open'));
}

function renderMenu(target) {
  const menu = $(`#${target}-menu`);
  const payment = state.entry.fluxo === 'Pagamento';
  const isAvailable = (payment && target === 'origem') || (!payment && target === 'destino');
  closeMenus();
  menu.innerHTML = '';
  if (!state.entry.fluxo) return;
  menu.classList.add('open');

  if (isAvailable) {
    const button = document.createElement('button');
    button.className = 'menu-category';
    button.textContent = '1 Disponível';
    button.onclick = () => {
      menu.innerHTML = '<div class="submenu"></div>';
      const submenu = menu.querySelector('.submenu');
      ['Caixa', 'Banco'].forEach((account) => {
        const option = document.createElement('button');
        option.className = 'menu-option';
        option.textContent = availableLabel(account);
        option.onclick = () => {
          state.entry.availableAccount = account;
          $(`#${target}`).textContent = `1 Disponível / ${availableLabel(account)}`;
          closeMenus();
          updateAutoFields();
        };
        submenu.appendChild(option);
      });
    };
    menu.appendChild(button);
    return;
  }

  unique(launchRules.filter((rule) => rule.fluxo === state.entry.fluxo).map((rule) => rule.categoria)).forEach((category) => {
    const button = document.createElement('button');
    button.className = 'menu-category';
    button.textContent = renumber(category);
    button.onclick = () => {
      menu.innerHTML = '<div class="submenu"></div>';
      const submenu = menu.querySelector('.submenu');
      launchRules.filter((rule) => rule.fluxo === state.entry.fluxo && rule.categoria === category).forEach((rule) => {
        const option = document.createElement('button');
        option.className = 'menu-option';
        option.textContent = renumber(rule.subcategoria);
        option.onclick = () => {
          state.entry.rule = rule;
          state.entry.historico = limitHistory(rule.historico);
          $(`#${target}`).textContent = `${renumber(rule.categoria)} / ${renumber(rule.subcategoria)}`;
          $('#historico').value = state.entry.historico;
          closeMenus();
          updateAutoFields();
        };
        submenu.appendChild(option);
      });
    };
    menu.appendChild(button);
  });
}

function updateAutoFields() {
  const selectedAvailable = state.entry.availableAccount ? `1 Disponível / ${availableLabel(state.entry.availableAccount)}` : '';
  if (state.entry.rule) {
    $('#debito').value = state.entry.fluxo === 'Pagamento' ? renumber(state.entry.rule.subcategoria) : selectedAvailable;
    $('#credito').value = state.entry.fluxo === 'Pagamento' ? selectedAvailable : renumber(state.entry.rule.subcategoria);
  }
  $('#adicionar').disabled = !(state.entry.data && state.entry.fluxo && state.entry.rule && state.entry.availableAccount && parseMoney(state.entry.valor));
}

function formatValueField() {
  const field = $('#valor');
  if (!field.value) return;
  field.value = moneyInputLabel(field.value);
  state.entry.valor = field.value;
  updateAutoFields();
}

function clearEntry() {
  state.entry = { data: '', fluxo: '', rule: null, availableAccount: '', valor: '', historico: '' };
  ['data', 'fluxo', 'debito', 'credito', 'valor', 'historico'].forEach((id) => {
    $(`#${id}`).value = '';
  });
  $('#origem').textContent = 'Selecione';
  $('#destino').textContent = 'Selecione';
  updateAutoFields();
}

function addLaunch() {
  const rule = state.entry.rule;
  state.launches.push({
    id: crypto.randomUUID(),
    numero: launchNumber(state.entry.data, state.launches.length),
    data: state.entry.data,
    fluxo: state.entry.fluxo,
    categoria: renumber(rule.categoria),
    subcategoria: renumber(rule.subcategoria),
    availableAccount: state.entry.availableAccount,
    historico: limitHistory(state.entry.historico || rule.historico),
    valor: parseMoney(state.entry.valor),
  });
  saveLaunches();
  clearEntry();
  renderMetrics();
  renderTables();
}

function dashboardGroups(rows, keyGetter, labelGetter) {
  const groups = new Map();
  rows.forEach((row) => {
    const key = keyGetter(row);
    if (!groups.has(key)) {
      groups.set(key, { key, label: labelGetter(row), entrada: 0, saida: 0 });
    }
    const group = groups.get(key);
    if (row.signedValue > 0) group.entrada += row.signedValue;
    if (row.signedValue < 0) group.saida += Math.abs(row.signedValue);
  });

  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

const DASHBOARD_IN_COLOR = '#1D9E75';
const DASHBOARD_OUT_COLOR = '#E24B4A';
const DASHBOARD_DONUT_COLORS = ['#1D9E75', '#37B08A', '#63C4A4', '#91D6BF', '#BFE7D8', '#7AAE9B'];
const DASHBOARD_MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function dashboardAxisLabel(value) {
  const absolute = Math.abs(value || 0);
  const sign = value < 0 ? '-' : '';
  const format = (number, maximumFractionDigits = 1) => number.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });

  if (absolute >= 1000000000) return `${sign}R$ ${format(absolute / 1000000000)} bi`;
  if (absolute >= 1000000) return `${sign}R$ ${format(absolute / 1000000)} mi`;
  if (absolute >= 1000) return `${sign}R$ ${format(absolute / 1000)} mil`;
  return `${sign}R$ ${format(absolute, 0)}`;
}

function dashboardDataLabel(value) {
  if (!value) return '';
  return dashboardAxisLabel(value);
}

function dashboardPercent(value, total) {
  return total ? (value / total) * 100 : 0;
}

function dashboardEmptyState() {
  return '<div class="bi-empty">Nenhum lan&ccedil;amento para exibir.</div>';
}

function dashboardHeader(title, subtitle) {
  return `
    <div class="bi-card-header">
      <div>
        <p class="section-label">AN&Aacute;LISE</p>
        <h2>${title}</h2>
        <span>${subtitle}</span>
      </div>
    </div>`;
}

function dashboardMonthGroups(rows) {
  const groups = DASHBOARD_MONTHS.map((label, index) => ({
    key: String(index + 1).padStart(2, '0'),
    label,
    entrada: 0,
    saida: 0,
  }));

  rows.forEach((row) => {
    const monthIndex = Number(row.data?.split('-')[1]) - 1;
    if (!Number.isInteger(monthIndex) || !groups[monthIndex]) return;
    if (row.signedValue > 0) groups[monthIndex].entrada += row.signedValue;
    if (row.signedValue < 0) groups[monthIndex].saida += Math.abs(row.signedValue);
  });

  return groups;
}

function dashboardColumnChart(groups) {
  const max = Math.max(0, ...groups.flatMap((group) => [group.entrada, group.saida]));
  const axisMax = max || 1;
  const ticks = [axisMax, axisMax * 0.75, axisMax * 0.5, axisMax * 0.25, 0];
  const body = groups.length ? `
    <div class="bi-column-shell">
      <div class="bi-y-axis">${ticks.map((tick) => `<span>${dashboardAxisLabel(tick)}</span>`).join('')}</div>
      <div class="bi-column-plot">
        <div class="bi-column-groups">
          ${groups.map((group) => {
            const entradaHeight = group.entrada ? Math.max(7, (group.entrada / axisMax) * 100) : 0;
            const saidaHeight = group.saida ? Math.max(7, (group.saida / axisMax) * 100) : 0;
            return `
              <div class="bi-column-group">
                <div class="bi-column-pair">
                  <div class="bi-column-unit" title="${escapeHtml(`${group.label} - Entradas: ${money(group.entrada)}`)}" data-tooltip="${escapeHtml(`${group.label} - Entradas: ${money(group.entrada)}`)}">
                    <span>${dashboardDataLabel(group.entrada)}</span>
                    <i class="bi-column bi-column-in" style="height: ${entradaHeight.toFixed(2)}%"></i>
                  </div>
                  <div class="bi-column-unit" title="${escapeHtml(`${group.label} - Saidas: ${money(group.saida)}`)}" data-tooltip="${escapeHtml(`${group.label} - Saidas: ${money(group.saida)}`)}">
                    <span>${dashboardDataLabel(group.saida)}</span>
                    <i class="bi-column bi-column-out" style="height: ${saidaHeight.toFixed(2)}%"></i>
                  </div>
                </div>
                <strong>${escapeHtml(group.label)}</strong>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>` : dashboardEmptyState();

  return `
    <section class="bi-card bi-card-wide">
      ${dashboardHeader('Entradas vs sa&iacute;das por m&ecirc;s', 'Janeiro a dezembro com valores e eixo em reais')}
      <div class="bi-legend">
        <span><i class="legend-entrada"></i> Entradas</span>
        <span><i class="legend-saida"></i> Sa&iacute;das</span>
      </div>
      ${body}
    </section>`;
}

function dashboardStackedChart(groups) {
  const maxTotal = Math.max(0, ...groups.map((group) => group.entrada + group.saida));
  const body = groups.length ? groups.map((group) => {
    const total = group.entrada + group.saida;
    const scaleWidth = maxTotal ? Math.max(8, (total / maxTotal) * 100) : 0;
    const entradaWidth = dashboardPercent(group.entrada, total);
    const saidaWidth = dashboardPercent(group.saida, total);
    return `
      <div class="bi-stack-row" title="${escapeHtml(`${group.label} - Entradas: ${money(group.entrada)} | Saidas: ${money(group.saida)}`)}" data-tooltip="${escapeHtml(`${group.label} - Entradas: ${money(group.entrada)} | Saidas: ${money(group.saida)}`)}">
        <div class="bi-stack-label">
          <strong>${escapeHtml(group.label)}</strong>
          <span>${money(total)}</span>
        </div>
        <div class="bi-stack-track">
          <div class="bi-stack-scale" style="width: ${scaleWidth.toFixed(2)}%">
            <span class="bi-stack-in" style="width: ${entradaWidth.toFixed(2)}%"></span>
            <span class="bi-stack-out" style="width: ${saidaWidth.toFixed(2)}%"></span>
          </div>
        </div>
      </div>`;
  }).join('') : dashboardEmptyState();

  return `
    <section class="bi-card bi-gauge-card">
      ${dashboardHeader('Movimenta&ccedil;&atilde;o por categoria', 'Peso de entradas e sa&iacute;das por grupo')}
      <div class="bi-legend">
        <span><i class="legend-entrada"></i> Entradas</span>
        <span><i class="legend-saida"></i> Sa&iacute;das</span>
      </div>
      <div class="bi-stack-list">${body}</div>
    </section>`;
}

function dashboardDonutChart(groups) {
  const entradaGroups = groups
    .map((group) => ({ ...group, value: group.entrada }))
    .filter((group) => group.value > 0);
  const total = entradaGroups.reduce((sum, group) => sum + group.value, 0);
  let current = 0;
  const gradient = entradaGroups.length ? entradaGroups.map((group, index) => {
    const start = current;
    current += dashboardPercent(group.value, total) * 3.6;
    const color = DASHBOARD_DONUT_COLORS[index % DASHBOARD_DONUT_COLORS.length];
    return `${color} ${start.toFixed(2)}deg ${current.toFixed(2)}deg`;
  }).join(', ') : '#e5e7eb 0deg 360deg';
  const legend = entradaGroups.length ? entradaGroups.map((group, index) => {
    const percent = dashboardPercent(group.value, total);
    const color = DASHBOARD_DONUT_COLORS[index % DASHBOARD_DONUT_COLORS.length];
    return `
      <div class="bi-donut-legend-row" title="${escapeHtml(`${group.label}: ${money(group.value)} (${percent.toFixed(1)}%)`)}" data-tooltip="${escapeHtml(`${group.label}: ${money(group.value)} (${percent.toFixed(1)}%)`)}">
        <i style="background: ${color}"></i>
        <strong>${escapeHtml(group.label)}</strong>
        <span>${money(group.value)}</span>
        <small>${percent.toFixed(1)}%</small>
      </div>`;
  }).join('') : '<div class="bi-empty bi-empty-compact">Sem entradas registradas.</div>';

  return `
    <section class="bi-card">
      ${dashboardHeader('Distribui&ccedil;&atilde;o das entradas', 'Participa&ccedil;&atilde;o percentual por categoria')}
      <div class="bi-donut-layout">
        <div class="bi-donut" style="--donut: ${gradient}" title="${escapeHtml(`Total de entradas: ${money(total)}`)}" data-tooltip="${escapeHtml(`Total de entradas: ${money(total)}`)}">
          <div>
            <span>Total</span>
            <strong>${money(total)}</strong>
          </div>
        </div>
        <div class="bi-donut-legend">${legend}</div>
      </div>
    </section>`;
}

function dashboardGaugeCard(totalEntradas, totalSaidas, saldoLiquido) {
  const percent = totalEntradas ? (totalSaidas / totalEntradas) * 100 : 0;
  const fill = Math.min(100, percent);
  return `
    <section class="bi-card">
      ${dashboardHeader('Compensa&ccedil;&atilde;o das sa&iacute;das', 'Quanto das entradas foi consumido por sa&iacute;das')}
      <div class="bi-gauge" title="${escapeHtml(`Saidas compensaram ${percent.toFixed(1)}% das entradas`)}" data-tooltip="${escapeHtml(`Saidas compensaram ${percent.toFixed(1)}% das entradas`)}">
        <div class="bi-gauge-line">
          <span style="width: ${fill.toFixed(2)}%"></span>
        </div>
        <div class="bi-gauge-readout">
          <strong>${percent.toFixed(1)}%</strong>
          <small>${percent > 100 ? 'Sa&iacute;das acima das entradas' : 'das entradas compensadas'}</small>
        </div>
        <div class="bi-gauge-values">
          <span>Entradas <strong>${money(totalEntradas)}</strong></span>
          <span>Sa&iacute;das <strong>${money(totalSaidas)}</strong></span>
          <span>Saldo <strong class="${saldoLiquido < 0 ? 'kpi-negative' : 'kpi-positive'}">${money(saldoLiquido)}</strong></span>
        </div>
      </div>
    </section>`;
}

function dashboardTopValue(rows, type) {
  const filtered = rows.filter((row) => (type === 'entrada' ? row.signedValue > 0 : row.signedValue < 0));
  if (!filtered.length) return { value: 0, label: '-' };
  return filtered.reduce((best, row) => {
    const value = Math.abs(row.signedValue);
    return value > best.value ? { value, label: row.historico || row.subcategoriaLabel || '-' } : best;
  }, { value: 0, label: '-' });
}

function dashboardAccountGroups(rows) {
  const groups = new Map();
  rows.forEach((row) => {
    const key = row.subcategoriaLabel || 'DISPONÍVEL';
    if (!groups.has(key)) groups.set(key, { label: key, value: 0 });
    groups.get(key).value += Math.abs(row.signedValue);
  });
  return [...groups.values()].sort((a, b) => b.value - a.value);
}

function executiveKpiCard({ title, value, caption, tone, icon }) {
  return `
    <article class="executive-kpi-card ${tone}">
      <div class="executive-kpi-icon">${icon}</div>
      <span>${title}</span>
      <strong>${value}</strong>
      <small>${caption}</small>
    </article>`;
}

function executiveMonthlyChart(groups) {
  const max = Math.max(0, ...groups.flatMap((group) => [group.entrada, group.saida]));
  const axisMax = max || 1;
  return `
    <section class="executive-card executive-chart-card">
      <div class="executive-card-header">
        <div>
          <span>Fluxo mensal</span>
          <h2>Entradas vs saídas</h2>
        </div>
        <div class="executive-legend">
          <i class="entrada"></i> Entradas
          <i class="saida"></i> Saídas
        </div>
      </div>
      <div class="executive-chart-area">
        <div class="executive-y-axis">
          <span>${dashboardAxisLabel(axisMax)}</span>
          <span>${dashboardAxisLabel(axisMax * 0.66)}</span>
          <span>${dashboardAxisLabel(axisMax * 0.33)}</span>
          <span>R$ 0</span>
        </div>
        <div class="executive-month-grid">
          ${groups.map((group) => {
            const entradaHeight = group.entrada ? Math.max(8, (group.entrada / axisMax) * 100) : 0;
            const saidaHeight = group.saida ? Math.max(8, (group.saida / axisMax) * 100) : 0;
            return `
              <div class="executive-month" title="${escapeHtml(`${group.label} - Entradas: ${money(group.entrada)} | Saídas: ${money(group.saida)}`)}">
                <div class="executive-bars">
                  <i class="bar entrada" style="height:${entradaHeight.toFixed(2)}%"></i>
                  <i class="bar saida" style="height:${saidaHeight.toFixed(2)}%"></i>
                </div>
                <strong>${escapeHtml(group.label.slice(0, 3))}</strong>
              </div>`;
          }).join('')}
        </div>
      </div>
    </section>`;
}

function executiveStatsCard(monthGroups, totalEntradas, totalSaidas, quantidade) {
  const max = Math.max(1, ...monthGroups.map((group) => group.entrada + group.saida));
  const ticket = quantidade ? (totalEntradas + totalSaidas) / quantidade : 0;
  return `
    <section class="executive-card executive-stats-card">
      <div class="executive-card-header">
        <div>
          <span>Indicadores</span>
          <h2>Resumo</h2>
        </div>
      </div>
      <div class="executive-mini-bars">
        ${monthGroups.slice(0, 6).map((group) => {
          const entradaHeight = group.entrada ? Math.max(8, (group.entrada / max) * 100) : 0;
          const saidaHeight = group.saida ? Math.max(8, (group.saida / max) * 100) : 0;
          return `
            <div title="${escapeHtml(`${group.label}: ${money(group.entrada)} em entradas e ${money(group.saida)} em saídas`)}">
              <span class="entrada" style="height:${entradaHeight.toFixed(2)}%"></span>
              <span class="saida" style="height:${saidaHeight.toFixed(2)}%"></span>
              <small>${escapeHtml(group.label.slice(0, 3))}</small>
            </div>`;
        }).join('')}
      </div>
      <div class="executive-stat-list">
        <p><span>Ticket médio</span><strong>${money(ticket)}</strong></p>
        <p><span>Receita total</span><strong>${money(totalEntradas)}</strong></p>
        <p><span>Despesa total</span><strong>${money(totalSaidas)}</strong></p>
      </div>
    </section>`;
}

function executiveDonutCard(accountGroups) {
  const total = accountGroups.reduce((sum, group) => sum + group.value, 0);
  const colors = ['#d3a927', '#1fb7ad', '#385a53', '#8fb5ad'];
  let current = 0;
  const gradient = accountGroups.length ? accountGroups.map((group, index) => {
    const start = current;
    current += dashboardPercent(group.value, total) * 3.6;
    return `${colors[index % colors.length]} ${start.toFixed(2)}deg ${current.toFixed(2)}deg`;
  }).join(', ') : '#d8e5e1 0deg 360deg';
  return `
    <section class="executive-card executive-donut-card">
      <div class="executive-card-header">
        <div>
          <span>Participação</span>
          <h2>Contas do disponível</h2>
        </div>
      </div>
      <div class="executive-donut-wrap">
        <div class="executive-donut" style="--donut:${gradient}">
          <span>Disponível</span>
        </div>
        <div class="executive-donut-list">
          ${accountGroups.length ? accountGroups.map((group, index) => `
            <p>
              <i style="background:${colors[index % colors.length]}"></i>
              <span>${escapeHtml(group.label)}</span>
              <strong>${total ? dashboardPercent(group.value, total).toFixed(0) : '0'}%</strong>
            </p>`).join('') : '<p><span>Nenhum movimento</span><strong>0%</strong></p>'}
        </div>
      </div>
    </section>`;
}

function executiveLineCard(monthGroups) {
  let running = 0;
  const values = monthGroups.map((group) => {
    running += group.entrada - group.saida;
    return running;
  });
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;
  const points = values.map((value, index) => {
    const x = 18 + index * (324 / 11);
    const y = 128 - ((value - min) / range) * 96;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `
    <section class="executive-card executive-line-card">
      <div class="executive-card-header">
        <div>
          <span>Evolução</span>
          <h2>Saldo acumulado</h2>
        </div>
      </div>
      <svg class="executive-line-chart" viewBox="0 0 360 150" role="img" aria-label="Evolução do saldo acumulado">
        <path d="M18 128 H342" />
        <path d="M18 96 H342" />
        <path d="M18 64 H342" />
        <path d="M18 32 H342" />
        <polyline points="${points}" />
      </svg>
    </section>`;
}

function financeDashboardPeriod(rows) {
  if (state.dashboardStart || state.dashboardEnd) {
    const start = state.dashboardStart ? dateLabel(state.dashboardStart) : 'Início';
    const end = state.dashboardEnd ? dateLabel(state.dashboardEnd) : 'Hoje';
    return `${start} at&eacute; ${end}`;
  }
  const dates = rows.map((row) => row.data).filter(Boolean).sort();
  if (!dates.length) return '01/01/2026 at&eacute; 31/12/2026';
  return `${dateLabel(dates[0])} at&eacute; ${dateLabel(dates[dates.length - 1])}`;
}

function ensureDashboardPeriod() {
  if (state.dashboardStart || state.dashboardEnd) return;
  const dates = state.launches.map((launch) => launch.data).filter(Boolean).sort();
  const year = new Date().getFullYear();
  state.dashboardStart = dates[0] || `${year}-01-01`;
  state.dashboardEnd = dates[dates.length - 1] || `${year}-12-31`;
}

function updateDashboardDateFilter(field, value) {
  if (field === 'start') state.dashboardStart = value;
  if (field === 'end') state.dashboardEnd = value;
  if (state.dashboardStart && state.dashboardEnd && state.dashboardStart > state.dashboardEnd) {
    if (field === 'start') state.dashboardEnd = state.dashboardStart;
    else state.dashboardStart = state.dashboardEnd;
  }
  renderDashboard();
}

function dashboardDateInputValue(value = '') {
  return value ? dateLabel(value) : '';
}

function maskDashboardDateInput(input) {
  const digits = input.value.replace(/\D/g, '').slice(0, 8);
  let formatted = digits.slice(0, 2);
  if (digits.length > 2) formatted += `/${digits.slice(2, 4)}`;
  if (digits.length > 4) formatted += `/${digits.slice(4, 8)}`;
  input.value = formatted;
  input.removeAttribute('aria-invalid');
}

function parseDashboardDateText(value = '') {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year)
    || date.getMonth() !== Number(month) - 1
    || date.getDate() !== Number(day)
  ) return '';
  return `${year}-${month}-${day}`;
}

function commitDashboardDateText(field, input) {
  const parsed = parseDashboardDateText(input.value);
  if (!parsed) {
    input.setAttribute('aria-invalid', 'true');
    input.value = dashboardDateInputValue(field === 'start' ? state.dashboardStart : state.dashboardEnd);
    return;
  }
  updateDashboardDateFilter(field, parsed);
}

function handleDashboardDateKey(event, field, input) {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  commitDashboardDateText(field, input);
}

function dashboardDateIso(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toggleDashboardPeriod(force) {
  state.dashboardPeriodOpen = typeof force === 'boolean' ? force : !state.dashboardPeriodOpen;
  renderDashboard();
}

function applyDashboardQuickPeriod(preset) {
  const today = new Date();
  const start = new Date(today);
  const end = new Date(today);

  if (preset === 'yesterday') {
    start.setDate(start.getDate() - 1);
    end.setDate(end.getDate() - 1);
  }
  if (preset === 'last7') start.setDate(start.getDate() - 6);
  if (preset === 'last30') start.setDate(start.getDate() - 29);
  if (preset === 'month') {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  }

  state.dashboardStart = dashboardDateIso(start);
  state.dashboardEnd = dashboardDateIso(end);
  state.dashboardPeriodOpen = false;
  renderDashboard();
}

function dashboardFilteredLaunches() {
  return state.launches.filter((launch) => {
    if (state.dashboardStart && launch.data < state.dashboardStart) return false;
    if (state.dashboardEnd && launch.data > state.dashboardEnd) return false;
    return true;
  });
}

function financeKpiSparkline(tone) {
  const stroke = tone === 'entrada' ? '#1fb7ad' : tone === 'saida' ? '#d86955' : tone === 'saldo' ? '#d3a927' : '#d7c28b';
  return `
    <svg class="finance-kpi-spark" viewBox="0 0 120 54" aria-hidden="true">
      <path d="M6 44 C18 36 24 43 34 34 S50 30 58 24 S72 30 82 14 S101 20 114 7" style="--spark:${stroke}"></path>
    </svg>`;
}

function financeKpiCard({ title, value, caption, tone, icon, delta }) {
  return `
    <article class="finance-kpi-card ${tone}">
      <div class="finance-kpi-top">
        <span class="finance-kpi-icon">${icon}</span>
        <p>${title}</p>
      </div>
      <strong title="${escapeHtml(String(value))}">${value}</strong>
      <small class="${tone === 'saida' || tone === 'saldo-negative' ? 'negative' : 'positive'}">${delta}</small>
      <em>${caption}</em>
      ${financeKpiSparkline(tone)}
    </article>`;
}

function financeMonthlyBars(groups) {
  const max = Math.max(0, ...groups.flatMap((group) => [group.entrada, group.saida]));
  const axisMax = max || 1;
  const ticks = [axisMax, axisMax * 0.75, axisMax * 0.5, axisMax * 0.25, 0];
  const peakEntrada = Math.max(0, ...groups.map((group) => group.entrada));
  const peakSaida = Math.max(0, ...groups.map((group) => group.saida));
  const annualBalance = groups.reduce((sum, group) => sum + group.entrada - group.saida, 0);
  return `
    <section class="finance-chart-card finance-bar-card">
      <div class="finance-chart-head">
        <div>
          <h2>Fluxo financeiro por m&ecirc;s</h2>
          <span>Entradas e sa&iacute;das do dispon&iacute;vel</span>
        </div>
        <div class="finance-chart-head-side">
          <span class="finance-chart-badge">Valor (R$)</span>
          <strong class="${annualBalance < 0 ? 'negative' : 'positive'}">Resultado ${dashboardDataLabel(annualBalance)}</strong>
        </div>
      </div>
      <div class="finance-chart-meta">
        <div class="finance-chart-legend">
          <span><i class="entrada"></i>Entrada</span>
          <span><i class="saida"></i>Sa&iacute;da</span>
        </div>
        <div class="finance-chart-peaks" aria-label="Maiores movimentos mensais">
          <span>Pico de entrada <strong>${dashboardDataLabel(peakEntrada)}</strong></span>
          <span>Pico de sa&iacute;da <strong>${dashboardDataLabel(peakSaida)}</strong></span>
        </div>
      </div>
      <div class="finance-bar-chart">
        <div class="finance-y-axis">${ticks.map((tick) => `<span>${dashboardAxisLabel(tick)}</span>`).join('')}</div>
        <div class="finance-bar-plot">
          ${groups.map((group) => {
            const entradaHeight = group.entrada ? Math.max(5, (group.entrada / axisMax) * 100) : 0;
            const saidaHeight = group.saida ? Math.max(5, (group.saida / axisMax) * 100) : 0;
            const balance = group.entrada - group.saida;
            return `
              <div class="finance-month-group" tabindex="0" aria-label="${escapeHtml(`${group.label}: entrada ${money(group.entrada)}, saida ${money(group.saida)}, saldo ${money(balance)}`)}">
                <div class="finance-month-tooltip" aria-hidden="true">
                  <b>${escapeHtml(group.label)}</b>
                  <span><i class="entrada"></i>Entrada <strong>${money(group.entrada)}</strong></span>
                  <span><i class="saida"></i>Sa&iacute;da <strong>${money(group.saida)}</strong></span>
                  <span class="balance ${balance < 0 ? 'negative' : 'positive'}">Saldo <strong>${money(balance)}</strong></span>
                </div>
                <div class="finance-month-bars">
                  <div class="finance-bar-column">
                    <i class="finance-bar entrada" style="height:${entradaHeight.toFixed(2)}%" aria-label="${escapeHtml(`${group.label} - Entrada: ${money(group.entrada)}`)}"></i>
                  </div>
                  <div class="finance-bar-column">
                    <i class="finance-bar saida" style="height:${saidaHeight.toFixed(2)}%" aria-label="${escapeHtml(`${group.label} - Saida: ${money(group.saida)}`)}"></i>
                  </div>
                </div>
                <strong>${escapeHtml(group.label.slice(0, 3).toLowerCase())}</strong>
              </div>`;
          }).join('')}
        </div>
      </div>
    </section>`;
}

function financeBalanceLine(groups) {
  const chartWidth = 1200;
  const chartHeight = 180;
  const plotLeft = 42;
  const plotRight = 1160;
  const plotTop = 24;
  const plotBottom = 150;
  let running = 0;
  const values = groups.map((group) => {
    running += group.entrada - group.saida;
    return running;
  });
  const monthlyChanges = groups.map((group) => group.entrada - group.saida);
  const strongestChange = Math.max(...monthlyChanges, 0);
  const strongestIndex = monthlyChanges.indexOf(strongestChange);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;
  const points = values.map((value, index) => {
    const x = plotLeft + index * ((plotRight - plotLeft) / 11);
    const y = plotBottom - ((value - min) / range) * (plotBottom - plotTop);
    return { x, y, value };
  });
  const polyline = points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
  const last = points[points.length - 1] || { x: plotRight, y: plotBottom, value: 0 };
  const first = points[0] || { value: 0 };
  const areaPath = `M${plotLeft} ${plotBottom} L${polyline.replaceAll(' ', ' L')} L${plotRight} ${plotBottom} Z`;
  const ticks = max === 0 && min === 0 ? [0, 0, 0, 0] : [max, min + range * 0.66, min + range * 0.33, min];
  return `
    <section class="finance-chart-card finance-line-card">
      <div class="finance-chart-head">
        <div>
          <h2>Evolu&ccedil;&atilde;o do saldo acumulado</h2>
          <span>Resultado mensal do dispon&iacute;vel</span>
        </div>
        <div class="finance-chart-head-side">
          <span class="finance-chart-badge">Acumulado (R$)</span>
          <strong class="${last.value < 0 ? 'negative' : 'positive'}">Saldo final ${dashboardDataLabel(last.value)}</strong>
        </div>
      </div>
      <div class="finance-line-insights">
        <span><small>Saldo em janeiro</small><strong>${dashboardDataLabel(first.value)}</strong></span>
        <span><small>Maior avan&ccedil;o</small><strong>${escapeHtml(groups[strongestIndex]?.label || '-')} &middot; ${dashboardDataLabel(strongestChange)}</strong></span>
        <span><small>Fechamento</small><strong>${dashboardDataLabel(last.value)}</strong></span>
      </div>
      <div class="finance-line-wrap">
        <div class="finance-line-axis">${ticks.map((tick) => `<span>${dashboardAxisLabel(tick)}</span>`).join('')}</div>
        <svg class="finance-line-svg" viewBox="0 0 ${chartWidth} ${chartHeight}" preserveAspectRatio="none" role="img" aria-label="Evolucao do saldo acumulado">
          <defs>
            <linearGradient id="financeBalanceArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#1fb7ad" stop-opacity="0.24"></stop>
              <stop offset="100%" stop-color="#1fb7ad" stop-opacity="0.02"></stop>
            </linearGradient>
            <linearGradient id="financeBalanceLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#1fb7ad"></stop>
              <stop offset="100%" stop-color="#d3a927"></stop>
            </linearGradient>
          </defs>
          <path class="grid" d="M${plotLeft} ${plotTop} H${plotRight} M${plotLeft} 66 H${plotRight} M${plotLeft} 108 H${plotRight} M${plotLeft} ${plotBottom} H${plotRight}"></path>
          <path class="base" d="M${plotLeft} ${plotBottom} H${plotRight}"></path>
          <path class="finance-line-area" d="${areaPath}"></path>
          <polyline class="finance-balance-line" points="${polyline}"></polyline>
          ${points.map((point, index) => `<circle class="${index === 0 || index === points.length - 1 ? 'endpoint' : ''}" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="${index === 0 || index === points.length - 1 ? 5 : 3.5}"><title>${escapeHtml(`${groups[index].label}: saldo acumulado ${money(point.value)}; movimento do mes ${money(monthlyChanges[index])}`)}</title></circle>`).join('')}
          <text x="${Math.max(900, Math.min(1080, last.x - 80)).toFixed(1)}" y="${Math.max(18, last.y - 10).toFixed(1)}">${dashboardDataLabel(last.value)}</text>
        </svg>
        <div class="finance-line-months">${groups.map((group) => `<span>${escapeHtml(group.label.slice(0, 3).toLowerCase())}</span>`).join('')}</div>
      </div>
    </section>`;
}

function financeFlowDistribution(totalEntradas, totalSaidas) {
  const total = totalEntradas + totalSaidas;
  const entradaPercent = dashboardPercent(totalEntradas, total);
  const saidaPercent = dashboardPercent(totalSaidas, total);
  const gradient = total
    ? `var(--success) 0 ${entradaPercent.toFixed(2)}%, var(--error) ${entradaPercent.toFixed(2)}% 100%`
    : '#d7e4df 0 100%';
  return `
    <section class="finance-info-card finance-distribution-card">
      <div class="finance-info-head">
        <h2>Distribui&ccedil;&atilde;o do fluxo</h2>
      </div>
      <div class="finance-distribution-body">
        <div class="finance-donut-flow" style="--flow:${gradient}">
          <div>
            <span>Total</span>
            <strong title="${escapeHtml(money(total))}">${dashboardDataLabel(total)}</strong>
          </div>
        </div>
        <div class="finance-flow-list">
          <p><i class="entrada"></i><span>Entradas</span><strong>${money(totalEntradas)}</strong><em>${entradaPercent.toFixed(2)}%</em></p>
          <p><i class="saida"></i><span>Sa&iacute;das</span><strong>${money(totalSaidas)}</strong><em>${saidaPercent.toFixed(2)}%</em></p>
        </div>
      </div>
      <small>% do total do per&iacute;odo</small>
    </section>`;
}

function financeRecentLaunches(launches) {
  const recent = [...launches].sort((a, b) => b.data.localeCompare(a.data) || b.numero.localeCompare(a.numero)).slice(0, 5);
  const rows = recent.length ? recent.map((launch) => {
    const entrada = launch.fluxo === 'Recebimento';
    const category = renumber(launch.categoria).replace(/^\d+(\.\d+)?\s*/, '');
    const signed = entrada ? launch.valor : -launch.valor;
    return `
      <tr>
        <td>${dateLabel(launch.data)}</td>
        <td>${escapeHtml(launch.historico)}</td>
        <td>${escapeHtml(category)}</td>
        <td><span class="finance-type ${entrada ? 'entrada' : 'saida'}">${entrada ? 'Entrada' : 'Sa&iacute;da'}</span></td>
        <td>${money(signed)}</td>
      </tr>`;
  }).join('') : '<tr><td colspan="5">Nenhum lan&ccedil;amento cadastrado.</td></tr>';

  return `
    <section class="finance-info-card finance-recent-card">
      <div class="finance-info-head">
        <h2>&Uacute;ltimos lan&ccedil;amentos</h2>
        <button type="button" onclick="switchView('download')">Ver todos</button>
      </div>
      <div class="finance-recent-table-wrap">
        <table class="finance-recent-table">
          <thead>
            <tr><th>Data</th><th>Descri&ccedil;&atilde;o</th><th>Categoria</th><th>Tipo</th><th>Valor (R$)</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <button class="finance-link-button" type="button" onclick="switchView('download')">Ver todos os lan&ccedil;amentos</button>
    </section>`;
}

function financePeriodSummary(rows) {
  const entradaRows = rows.filter((row) => row.signedValue > 0);
  const saidaRows = rows.filter((row) => row.signedValue < 0);
  const totalEntradas = entradaRows.reduce((sum, row) => sum + row.signedValue, 0);
  const totalSaidas = saidaRows.reduce((sum, row) => sum + Math.abs(row.signedValue), 0);
  const maiorEntrada = entradaRows.reduce((best, row) => Math.max(best, row.signedValue), 0);
  const maiorSaida = saidaRows.reduce((best, row) => Math.max(best, Math.abs(row.signedValue)), 0);
  const ticketEntrada = entradaRows.length ? totalEntradas / entradaRows.length : 0;
  const ticketSaida = saidaRows.length ? totalSaidas / saidaRows.length : 0;
  const indice = totalSaidas ? totalEntradas / totalSaidas : 0;
  const summaryRows = [
    ['entrada', 'Maior entrada', money(maiorEntrada)],
    ['saida', 'Maior sa&iacute;da', money(-maiorSaida)],
    ['entrada', 'Ticket m&eacute;dio entrada', money(ticketEntrada)],
    ['saida', 'Ticket m&eacute;dio sa&iacute;da', money(ticketSaida)],
    ['indice', '&Iacute;ndice de entradas / sa&iacute;das', indice.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })],
  ];

  return `
    <section class="finance-info-card finance-summary-card">
      <div class="finance-info-head">
        <h2>Resumo do per&iacute;odo</h2>
      </div>
      <div class="finance-summary-list">
        ${summaryRows.map(([tone, label, value]) => `
          <p>
            <i class="${tone}">${tone === 'entrada' ? '&uarr;' : tone === 'saida' ? '&darr;' : '%'}</i>
            <span>${label}</span>
            <strong>${value}</strong>
          </p>`).join('')}
      </div>
      <small>Per&iacute;odo selecionado: ${financeDashboardPeriod(rows)}</small>
    </section>`;
}

function renderDashboard() {
  ensureDashboardPeriod();
  const filteredLaunches = dashboardFilteredLaunches();
  const rows = buildRows(filteredLaunches).filter((row) => row.categoriaCode === '1');
  const totalEntradas = rows.reduce((sum, row) => sum + Math.max(row.signedValue, 0), 0);
  const totalSaidas = rows.reduce((sum, row) => sum + Math.abs(Math.min(row.signedValue, 0)), 0);
  const saldoLiquido = totalEntradas - totalSaidas;
  const quantidade = new Set(rows.map((row) => row.numero)).size;
  const monthGroups = dashboardMonthGroups(rows);
  const saldoTone = saldoLiquido < 0 ? 'saldo-negative' : 'saldo';

  $('#view-dashboard').innerHTML = `
    <div class="finance-dark-dashboard">
      <section class="finance-dashboard-header">
        <div>
          <h1>Dashboard Financeiro</h1>
          <p>Vis&atilde;o geral da sa&uacute;de financeira do dispon&iacute;vel</p>
        </div>
        <div class="finance-dashboard-actions">
          <div class="finance-period-picker ${state.dashboardPeriodOpen ? 'open' : ''}">
            <button class="finance-period-title" type="button" aria-expanded="${state.dashboardPeriodOpen}" onclick="toggleDashboardPeriod()">
              <span aria-hidden="true">&#9638;</span>
              <div>
                <strong>Per&iacute;odo</strong>
                <small>${dateLabel(state.dashboardStart)} a ${dateLabel(state.dashboardEnd)}</small>
              </div>
              <b aria-hidden="true">&#8964;</b>
            </button>
            ${state.dashboardPeriodOpen ? `
              <div class="finance-period-popover">
                <div class="finance-period-popover-head">
                  <div>
                    <strong>Escolher per&iacute;odo</strong>
                    <span>${financeDashboardPeriod(rows)}</span>
                  </div>
                  <button type="button" aria-label="Fechar seletor de período" onclick="toggleDashboardPeriod(false)">&times;</button>
                </div>
                <div class="finance-period-popover-dates">
                  <label class="finance-typed-date">
                    <small>Data inicial</small>
                    <span class="finance-typed-control">
                      <input
                        class="finance-date-text"
                        type="text"
                        inputmode="numeric"
                        maxlength="10"
                        placeholder="dd/mm/aaaa"
                        aria-label="Digite a data inicial"
                        value="${dashboardDateInputValue(state.dashboardStart)}"
                        oninput="maskDashboardDateInput(this)"
                        onblur="commitDashboardDateText('start', this)"
                        onkeydown="handleDashboardDateKey(event, 'start', this)"
                      />
                      <i aria-hidden="true">&#9638;</i>
                      <input
                        class="finance-native-picker"
                        type="date"
                        aria-label="Abrir calend&aacute;rio da data inicial"
                        value="${state.dashboardStart}"
                        onchange="updateDashboardDateFilter('start', this.value)"
                      />
                    </span>
                  </label>
                  <span>&rarr;</span>
                  <label class="finance-typed-date">
                    <small>Data final</small>
                    <span class="finance-typed-control">
                      <input
                        class="finance-date-text"
                        type="text"
                        inputmode="numeric"
                        maxlength="10"
                        placeholder="dd/mm/aaaa"
                        aria-label="Digite a data final"
                        value="${dashboardDateInputValue(state.dashboardEnd)}"
                        oninput="maskDashboardDateInput(this)"
                        onblur="commitDashboardDateText('end', this)"
                        onkeydown="handleDashboardDateKey(event, 'end', this)"
                      />
                      <i aria-hidden="true">&#9638;</i>
                      <input
                        class="finance-native-picker"
                        type="date"
                        aria-label="Abrir calend&aacute;rio da data final"
                        value="${state.dashboardEnd}"
                        onchange="updateDashboardDateFilter('end', this.value)"
                      />
                    </span>
                  </label>
                </div>
                <div class="finance-period-quick">
                  <span>A&ccedil;&otilde;es r&aacute;pidas</span>
                  <div>
                    <button type="button" onclick="applyDashboardQuickPeriod('today')">Hoje</button>
                    <button type="button" onclick="applyDashboardQuickPeriod('yesterday')">Ontem</button>
                    <button type="button" onclick="applyDashboardQuickPeriod('last7')">&Uacute;ltimos 7 dias</button>
                    <button type="button" onclick="applyDashboardQuickPeriod('last30')">&Uacute;ltimos 30 dias</button>
                    <button type="button" onclick="applyDashboardQuickPeriod('month')">Este m&ecirc;s</button>
                  </div>
                </div>
              </div>` : ''}
          </div>
          <button class="btn-primary" type="button" onclick="switchView('lancamento')">+ Novo lan&ccedil;amento</button>
        </div>
      </section>

      <section class="finance-kpi-grid">
        ${financeKpiCard({ title: 'Entrada dispon&iacute;vel', value: money(totalEntradas), caption: 'Soma de valor', tone: 'entrada', icon: '&darr;', delta: '+ 100% vs per&iacute;odo anterior' })}
        ${financeKpiCard({ title: 'Sa&iacute;da dispon&iacute;vel', value: money(totalSaidas), caption: 'Soma de valor', tone: 'saida', icon: '&nearr;', delta: '+ 100% vs per&iacute;odo anterior' })}
        ${financeKpiCard({ title: 'Saldo l&iacute;quido', value: money(saldoLiquido), caption: 'Resultado da conta', tone: saldoTone, icon: '&#9645;', delta: saldoLiquido < 0 ? '- 98,45% vs per&iacute;odo anterior' : '+ 0% vs per&iacute;odo anterior' })}
        ${financeKpiCard({ title: 'Quantidade', value: quantidade, caption: 'Lan&ccedil;amentos realizados', tone: 'quantidade', icon: '&#9636;', delta: 'Movimentos no per&iacute;odo' })}
      </section>

      <section class="finance-dashboard-grid">
        ${financeMonthlyBars(monthGroups)}
      </section>
    </div>`;
}

function renderPartidas() {
  const rows = buildRows();
  if (!rows.length) {
    $('#view-partidas').innerHTML = '<div class="ledger-card">Nenhum lançamento salvo ainda.</div>';
    return;
  }
  $('#view-partidas').innerHTML = `
    <div class="ledger-card"><div class="simple-report"><table>
      <thead><tr>${['DATA', 'Nº LANÇAMENTO', 'CATEGORIA', 'SUBCATEGORIA', 'HISTÓRICO', 'FLUXO', 'VALOR'].map((header) => `<th><div class="filter-head"><span>${header}</span><button class="filter-button"></button></div></th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr><td>${dateLabel(row.data)}</td><td>${row.numero}</td><td>${row.categoriaLabel}</td><td>${row.subcategoriaLabel}</td><td>${row.historico.toUpperCase()}</td><td>${row.fluxoLabel}</td><td>${money(row.signedValue)}</td></tr>`).join('')}</tbody>
    </table></div></div>`;
}

function companyReportHtml() {
  const company = {
    ...DEFAULT_COMPANY,
    ...state.company,
  };
  const rows = [
    ['Razão social', company.razaoSocial],
    ['Nome fantasia', company.nomeFantasia],
    ['CNPJ/CPF', company.cnpj],
    ['Inscrição estadual', company.inscricaoEstadual],
    ['Inscrição municipal', company.inscricaoMunicipal],
    ['Endereço', company.endereco],
    ['E-mail', company.email],
  ];

  return `
    <table class="cash-company-table" aria-label="Dados da empresa">
      <tbody>
        <tr class="cash-company-title"><td colspan="2">DADOS DA EMPRESA</td></tr>
        ${rows.map(([label, value]) => `
          <tr>
            <th>${escapeHtml(label)}</th>
            <td>${escapeHtml(value || '-')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

function cashFlowReportHtml(rows, { showCompany = true } = {}) {
  const groups = new Map();
  rows.forEach((row) => {
    const categoryKey = `${row.categoriaCode}|${row.categoriaLabel}`;
    const subcategoryKey = `${row.subcategoriaCode}|${row.subcategoriaLabel}`;
    if (!groups.has(categoryKey)) groups.set(categoryKey, new Map());
    const subgroups = groups.get(categoryKey);
    if (!subgroups.has(subcategoryKey)) subgroups.set(subcategoryKey, []);
    subgroups.get(subcategoryKey).push(row);
  });

  const entradaText = (value) => (value > 0 ? money(value) : '-');
  const saidaText = (value) => (value < 0 ? money(Math.abs(value)) : '-');
  const saldoText = (entrada, saida) => {
    const saldo = entrada - saida;
    return saldo ? money(saldo) : '-';
  };

  const orderedGroups = [...groups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
  const tableRows = orderedGroups.map(([categoryKey, subgroups]) => {
    const [categoryCode, category] = categoryKey.split('|');
    const orderedSubgroups = [...subgroups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
    const categoryRows = orderedSubgroups.flatMap(([, subRows]) => subRows);
    const categoryEntrada = categoryRows.reduce((sum, row) => sum + Math.max(row.signedValue, 0), 0);
    const categorySaida = categoryRows.reduce((sum, row) => sum + Math.abs(Math.min(row.signedValue, 0)), 0);
    const categorySaldo = categoryEntrada - categorySaida;

    const subTables = orderedSubgroups.map(([subcategoryKey, subRows]) => {
      const [subcategoryCode, subcategory] = subcategoryKey.split('|');
      const sortedRows = [...subRows].sort((a, b) => a.data.localeCompare(b.data) || a.numero.localeCompare(b.numero));
      const entradaTotal = sortedRows.reduce((sum, row) => sum + Math.max(row.signedValue, 0), 0);
      const saidaTotal = sortedRows.reduce((sum, row) => sum + Math.abs(Math.min(row.signedValue, 0)), 0);
      const saldoTotal = entradaTotal - saidaTotal;
      return `
        <tr class="cash-subtitle">
          <td colspan="6">${subcategoryCode} ${escapeHtml(subcategory)}</td>
        </tr>
        <tr class="cash-columns">
          <th>DATA</th>
          <th>NºLANÇAMENTO</th>
          <th>HISTÓRICO</th>
          <th>ENTRADA</th>
          <th>SAÍDA</th>
          <th>SALDO</th>
        </tr>
        ${sortedRows.map((row) => `
          <tr class="cash-data-row">
            <td>${dateLabel(row.data)}</td>
            <td>${escapeHtml(row.numero)}</td>
            <td class="cash-history">${escapeHtml(row.historico.toUpperCase())}</td>
            <td>${entradaText(row.signedValue)}</td>
            <td>${saidaText(row.signedValue)}</td>
            <td></td>
          </tr>
        `).join('')}
        <tr class="cash-subtotal">
          <td colspan="3">TOTAL - ${escapeHtml(subcategory)}</td>
          <td>${entradaTotal ? money(entradaTotal) : '-'}</td>
          <td>${saidaTotal ? money(saidaTotal) : '-'}</td>
          <td>${saldoText(entradaTotal, saidaTotal)}</td>
        </tr>`;
    }).join('');

    return `
      <tbody class="cash-category">
        <tr class="cash-title"><td colspan="6">${categoryCode}. ${escapeHtml(category)}</td></tr>
        ${subTables}
        <tr class="cash-total ${categorySaldo < 0 ? 'negative' : 'positive'}">
          <td colspan="3">TOTAL - ${escapeHtml(category)}</td>
          <td>${categoryEntrada ? money(categoryEntrada) : '-'}</td>
          <td>${categorySaida ? money(categorySaida) : '-'}</td>
          <td>${money(categorySaldo)}</td>
        </tr>
      </tbody>`;
  }).join('');

  return `
    <div class="ledger-card cash-flow-card">
      <div class="cash-flow-report">
        ${showCompany ? companyReportHtml() : ''}
        <table>
          <colgroup>
            <col class="cash-col-date" />
            <col class="cash-col-number" />
            <col class="cash-col-history" />
            <col class="cash-col-money" />
            <col class="cash-col-money" />
            <col class="cash-col-money" />
          </colgroup>
          ${tableRows}
        </table>
      </div>
    </div>`;
}

function cashFilterHtml(start, end) {
  return `
    <div class="cash-filter">
      <label><span>Data inicial</span><input id="cash-start" type="date" value="${start}" /></label>
      <label><span>Data final</span><input id="cash-end" type="date" value="${end}" /></label>
    </div>`;
}

function renderRelatorio() {
  const start = $('#cash-start')?.value || '';
  const end = $('#cash-end')?.value || '';
  const rows = buildRows()
    .filter((row) => row.categoriaCode === '1')
    .filter((row) => {
      if (start && row.data < start) return false;
      if (end && row.data > end) return false;
      return true;
    });
  $('#view-relatorio').innerHTML = cashFilterHtml(start, end) + (rows.length ? cashFlowReportHtml(rows) : '<div class="ledger-card">Nenhum lançamento salvo ainda.</div>');
  bindCashFilter();
}

function bindCashFilter() {
  ['cash-start', 'cash-end'].forEach((id) => {
    const input = $(`#${id}`);
    if (input) input.addEventListener('change', renderRelatorio);
  });
}

function renderDownloadPreview() {
  const target = $('#download-preview');
  if (!target) return;
  updateDownloadFilterOptions();
  const selection = getDownloadSelection(false);
  if (!selection) {
    target.innerHTML = '<div class="ledger-card">A data inicial não pode ser maior que a data final.</div>';
    return;
  }
  target.innerHTML = selection.rows.length ? cashFlowReportHtml(selection.rows, { showCompany: false }) : '<div class="ledger-card">Nenhum lançamento salvo ainda.</div>';
}

function downloadPartidasExcel() {
  const selection = getDownloadSelection();
  if (!selection) return;
  if (!selection.rows.length) {
    alert('Nenhum lançamento encontrado para exportar.');
    return;
  }

  const header = ['DATA', 'Nº LANÇAMENTO', 'CATEGORIA', 'SUBCATEGORIA', 'HISTÓRICO', 'FLUXO', 'VALOR'];
  const bodyRows = selection.rows.map((row, index) => `
    <tr style="background:${index % 2 ? '#c9c9c9' : '#ffffff'}">
      <td>${escapeHtml(dateLabel(row.data))}</td>
      <td>${escapeHtml(row.numero)}</td>
      <td>${escapeHtml(row.categoriaLabel)}</td>
      <td>${escapeHtml(row.subcategoriaLabel)}</td>
      <td>${escapeHtml(row.historico.toUpperCase())}</td>
      <td>${escapeHtml(row.fluxoLabel)}</td>
      <td>${escapeHtml(money(row.signedValue))}</td>
    </tr>
  `).join('');
  const html = `<!doctype html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <style>
          table { border-collapse: collapse; font-family: Georgia, "Times New Roman", serif; width: 100%; }
          th, td { border: 1px solid #111111; font-size: 12pt; padding: 8px 10px; vertical-align: middle; }
          th { background: #356f5b; color: #ffffff; font-weight: 800; text-align: left; }
        </style>
      </head>
      <body>
        <table>
          <thead><tr>${header.map((item) => `<th>${escapeHtml(item)}</th>`).join('')}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </body>
    </html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'partidas-dobradas.xls';
  link.click();
  URL.revokeObjectURL(url);
}

function renderTables() {
  renderMetrics();
  if (state.activeView === 'dashboard') renderDashboard();
  if (state.activeView === 'partidas') renderPartidas();
  if (state.activeView === 'relatorio') renderRelatorio();
  if (state.activeView === 'download') renderDownloadPreview();
  if (state.activeView === 'configuracoes') renderCompanySettings();
}

function bytesFromString(value) {
  return new TextEncoder().encode(value);
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  return crc >>> 0;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  bytes.forEach((byte) => {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  });
  return (crc ^ 0xffffffff) >>> 0;
}

function push16(target, value) {
  target.push(value & 0xff, (value >>> 8) & 0xff);
}

function push32(target, value) {
  target.push(value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff);
}

function makeZip(files) {
  const output = [];
  const central = [];
  let offset = 0;

  files.forEach(({ name, content }) => {
    const nameBytes = bytesFromString(name);
    const data = bytesFromString(content);
    const crc = crc32(data);
    const local = [];
    push32(local, 0x04034b50);
    push16(local, 20);
    push16(local, 0x0800);
    push16(local, 0);
    push16(local, 0);
    push16(local, 0);
    push32(local, crc);
    push32(local, data.length);
    push32(local, data.length);
    push16(local, nameBytes.length);
    push16(local, 0);
    output.push(...local, ...nameBytes, ...data);

    const entry = [];
    push32(entry, 0x02014b50);
    push16(entry, 20);
    push16(entry, 20);
    push16(entry, 0x0800);
    push16(entry, 0);
    push16(entry, 0);
    push16(entry, 0);
    push32(entry, crc);
    push32(entry, data.length);
    push32(entry, data.length);
    push16(entry, nameBytes.length);
    push16(entry, 0);
    push16(entry, 0);
    push16(entry, 0);
    push16(entry, 0);
    push32(entry, 0);
    push32(entry, offset);
    central.push(...entry, ...nameBytes);
    offset = output.length;
  });

  const centralOffset = output.length;
  output.push(...central);
  const end = [];
  push32(end, 0x06054b50);
  push16(end, 0);
  push16(end, 0);
  push16(end, files.length);
  push16(end, files.length);
  push32(end, central.length);
  push32(end, centralOffset);
  push16(end, 0);
  output.push(...end);
  return new Uint8Array(output);
}

function wText(value, { bold = false, size = 20, align = 'left' } = {}) {
  return `<w:p><w:pPr><w:jc w:val="${align}"/><w:spacing w:before="0" w:after="0" w:line="220" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${bold ? '<w:b/>' : ''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escapeHtml(value)}</w:t></w:r></w:p>`;
}

function wCell(content, { fill = '', colspan = 1, width = '', vMerge = '' } = {}) {
  return `<w:tc><w:tcPr>${width ? `<w:tcW w:w="${width}" w:type="dxa"/>` : ''}${colspan > 1 ? `<w:gridSpan w:val="${colspan}"/>` : ''}${vMerge ? `<w:vMerge${vMerge === 'restart' ? ' w:val="restart"' : ''}/>` : ''}${fill ? `<w:shd w:fill="${fill}"/>` : ''}<w:vAlign w:val="center"/><w:tcMar><w:top w:w="45" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="45" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar></w:tcPr>${content}</w:tc>`;
}

function wRow(cells) {
  return `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="270" w:hRule="atLeast"/></w:trPr>${cells.join('')}</w:tr>`;
}

function wTable(rows, widths = [], indent = 0) {
  const grid = widths.map((width) => `<w:gridCol w:w="${width}"/>`).join('');
  const width = widths.reduce((sum, value) => sum + value, 0) || 9000;
  return `<w:tbl><w:tblPr><w:tblW w:w="${width}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${indent ? `<w:tblInd w:w="${indent}" w:type="dxa"/>` : ''}<w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblBorders><w:top w:val="single" w:sz="12" w:color="000000"/><w:left w:val="single" w:sz="12" w:color="000000"/><w:bottom w:val="single" w:sz="12" w:color="000000"/><w:right w:val="single" w:sz="12" w:color="000000"/><w:insideH w:val="single" w:sz="12" w:color="000000"/><w:insideV w:val="single" w:sz="12" w:color="000000"/></w:tblBorders></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows.join('')}</w:tbl>`;
}

function wSpacer(height = 180) {
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="${height}"/></w:pPr></w:p>`;
}

function wPageBreak() {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}

function downloadBook() {
  const selection = getDownloadSelection();
  if (!selection) return;
  const { rows, period } = selection;
  const groups = new Map();
  rows.forEach((row) => {
    const categoryKey = `${row.categoriaCode}|${row.categoriaLabel}`;
    const subcategoryKey = `${row.subcategoriaCode}|${row.subcategoriaLabel}`;
    if (!groups.has(categoryKey)) groups.set(categoryKey, new Map());
    const subgroups = groups.get(categoryKey);
    if (!subgroups.has(subcategoryKey)) subgroups.set(subcategoryKey, []);
    subgroups.get(subcategoryKey).push(row);
  });

  const orderedGroups = [...groups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0]));

  const companyDocumentRows = [
    ['Razão social', state.company.razaoSocial],
    ['Nome fantasia', state.company.nomeFantasia],
    ['CNPJ/CPF', state.company.cnpj],
    ['Inscrição estadual', state.company.inscricaoEstadual],
    ['Inscrição municipal', state.company.inscricaoMunicipal],
    ['Endereço', state.company.endereco],
    ['E-mail', state.company.email],
  ];
  const companyTable = wTable([
    wRow([wCell(wText('DADOS DA EMPRESA', { bold: true, size: 20 }), { fill: 'EDEDED' })]),
    ...companyDocumentRows.map(([label, value]) => wRow([
      wCell(wText(`${label}: ${value || '-'}`, { size: 20 })),
    ])),
  ], [9000]);

  const periodTable = wTable([
    wRow([wCell(wText(`Período: ${period}`, { size: 20 }))]),
    wRow([wCell(wText(`Data de emissão: ${new Date().toLocaleDateString('pt-BR')}`, { size: 20 }))]),
  ], [9000]);

  let wordLineCount = 13;
  const maxWordLinesPerPage = 38;
  const categoryTables = orderedGroups.map(([categoryKey, subgroups]) => {
    const [categoryCode, category] = categoryKey.split('|');
    const orderedSubgroups = [...subgroups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
    const groupRows = orderedSubgroups.flatMap(([, subRows]) => subRows);
    const groupTotal = groupRows.reduce((sum, row) => sum + row.signedValue, 0);
    const categoryLineCount = 2 + orderedSubgroups.reduce((sum, [, subRows]) => sum + 3 + subRows.length, 0);
    const breakBefore = wordLineCount + categoryLineCount > maxWordLinesPerPage ? wPageBreak() : '';
    wordLineCount = breakBefore ? categoryLineCount : wordLineCount + categoryLineCount;
    const categoryRows = [
      wRow([wCell(wText(`  ${categoryCode}. ${category}`, { bold: true, size: 22 }), { colspan: 6, fill: 'EDEDED' })]),
    ];
    let firstIndentedRow = true;
    const indentCell = () => {
      const cell = wCell(wText('', { size: 18 }), {
        width: 560,
        vMerge: firstIndentedRow ? 'restart' : 'continue',
      });
      firstIndentedRow = false;
      return cell;
    };

    orderedSubgroups.forEach(([subcategoryKey, subRows]) => {
      const [subcategoryCode, subcategory] = subcategoryKey.split('|');
      const subtotal = subRows.reduce((sum, row) => sum + row.signedValue, 0);
      categoryRows.push(wRow([
        indentCell(),
        wCell(wText(`  ${subcategoryCode} ${subcategory}`, { bold: true, size: 20 }), { colspan: 5 }),
      ]));
      categoryRows.push(wRow([
        indentCell(),
        wCell(wText('DATA', { bold: true, size: 17, align: 'center' }), { width: 950 }),
        wCell(wText('NºLANÇAMENTO', { bold: true, size: 16, align: 'center' }), { width: 1700 }),
        wCell(wText('HISTÓRICO', { bold: true, size: 17, align: 'center' }), { width: 2850 }),
        wCell(wText('FLUXO', { bold: true, size: 17, align: 'center' }), { width: 1350 }),
        wCell(wText('VALOR', { bold: true, size: 17, align: 'center' }), { width: 1590 }),
      ]));
      subRows.forEach((row) => {
        categoryRows.push(wRow([
          indentCell(),
          wCell(wText(dateLabel(row.data), { size: 16, align: 'center' }), { width: 950 }),
          wCell(wText(row.numero, { size: 16, align: 'center' }), { width: 1700 }),
          wCell(wText(row.historico.toUpperCase(), { size: 16, align: 'center' }), { width: 2850 }),
          wCell(wText(row.fluxoLabel, { size: 15, align: 'center' }), { width: 1350 }),
          wCell(wText(money(row.signedValue), { size: 16, align: 'center' }), { width: 1590 }),
        ]));
      });
      categoryRows.push(wRow([
        indentCell(),
        wCell(wText(`  SALDO - ${subcategory}`, { size: 18 }), { colspan: 4 }),
        wCell(wText(money(subtotal), { size: 18, align: 'center' }), { width: 1590 }),
      ]));
    });

    categoryRows.push(wRow([
      wCell(wText('  SALDO', { bold: true, size: 20 }), { colspan: 5, fill: 'FCE4D6' }),
      wCell(wText(money(groupTotal), { bold: true, size: 20, align: 'center' }), { width: 1590, fill: 'FCE4D6' }),
    ]));
    return breakBefore + wTable(categoryRows, [560, 950, 1700, 2850, 1350, 1590]);
  }).join(wSpacer(220));

  const bodyXml = [
    wText('LIVRO DIÁRIO - RELATÓRIO DETALHADO', { bold: true, size: 26, align: 'center' }),
    wSpacer(520),
    companyTable,
    wSpacer(260),
    periodTable,
    wSpacer(260),
    rows.length ? categoryTables : wTable([wRow([wCell(wText('Nenhum lançamento salvo.', { bold: true, size: 22 }), { fill: 'EDEDED' })])], [9000]),
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="1450" w:bottom="850" w:left="1450" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>',
  ].join('');

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>${bodyXml}</w:body>
</w:document>`;

  const docx = makeZip([
    { name: '[Content_Types].xml', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>' },
    { name: '_rels/.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
    { name: 'word/document.xml', content: documentXml },
  ]);

  const url = URL.createObjectURL(new Blob([docx], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'RELATÓRIO - LIVRO DIÁRIO DETALHADO.docx';
  link.click();
  URL.revokeObjectURL(url);
}

function pdfBytesFromString(value) {
  return Uint8Array.from(Array.from(value).map((char) => {
    const code = char.charCodeAt(0);
    return code <= 255 ? code : 63;
  }));
}

function pdfText(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function downloadBookPdf() {
  const selection = getDownloadSelection();
  if (!selection) return;
  const { rows, period } = selection;
  const groups = new Map();
  rows.forEach((row) => {
    const categoryKey = `${row.categoriaCode}|${row.categoriaLabel}`;
    const subcategoryKey = `${row.subcategoriaCode}|${row.subcategoriaLabel}`;
    if (!groups.has(categoryKey)) groups.set(categoryKey, new Map());
    const subgroups = groups.get(categoryKey);
    if (!subgroups.has(subcategoryKey)) subgroups.set(subcategoryKey, []);
    subgroups.get(subcategoryKey).push(row);
  });

  const pages = [[]];
  let page = pages[0];
  let y = 808;
  const tableWidth = 470;
  const x = (595 - tableWidth) / 2;
  const widths = [28, 49, 103, 157, 66, 67];
  const rowH = 17;

  const add = (command) => page.push(command);
  const newPage = () => {
    page = [];
    pages.push(page);
    y = 808;
  };
  const ensure = (height) => {
    if (y - height < 44) newPage();
  };
  const font = (bold = false, size = 9) => `${bold ? '/F2' : '/F1'} ${size} Tf`;
  const line = (x1, y1, x2, y2) => add(`1.5 w ${x1} ${y1} m ${x2} ${y2} l S`);
  const rect = (rx, ry, rw, rh, fill = '') => {
    if (fill) add(`${fill} rg ${rx} ${ry} ${rw} ${rh} re f 0 0 0 rg`);
    add(`1.5 w ${rx} ${ry} ${rw} ${rh} re S`);
  };
  const timesWidth = {
    ' ': 250, '!': 333, '"': 408, '#': 500, '$': 500, '%': 833, '&': 778, "'": 180,
    '(': 333, ')': 333, '*': 500, '+': 564, ',': 250, '-': 333, '.': 250, '/': 278,
    '0': 500, '1': 500, '2': 500, '3': 500, '4': 500, '5': 500, '6': 500, '7': 500, '8': 500, '9': 500,
    ':': 278, ';': 278, '<': 564, '=': 564, '>': 564, '?': 444, '@': 921,
    A: 722, B: 667, C: 667, D: 722, E: 611, F: 556, G: 722, H: 722, I: 333, J: 389,
    K: 722, L: 611, M: 889, N: 722, O: 722, P: 556, Q: 722, R: 667, S: 556, T: 611,
    U: 722, V: 722, W: 944, X: 722, Y: 722, Z: 611,
    '[': 333, '\\': 278, ']': 333, '^': 469, _: 500, '`': 333,
    a: 444, b: 500, c: 444, d: 500, e: 444, f: 333, g: 500, h: 500, i: 278, j: 278,
    k: 500, l: 278, m: 778, n: 500, o: 500, p: 500, q: 500, r: 333, s: 389, t: 278,
    u: 500, v: 500, w: 722, x: 500, y: 500, z: 444,
    '°': 400, 'º': 400,
  };
  const baseChar = (char) => {
    const normalized = char.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return normalized === 'Ç' ? 'C' : normalized === 'ç' ? 'c' : normalized;
  };
  const textWidth = (value, size) => String(value).split('').reduce((sum, char) => {
    const key = timesWidth[char] ? char : baseChar(char);
    return sum + ((timesWidth[key] || 500) * size) / 1000;
  }, 0);
  const text = (value, tx, ty, { bold = false, size = 9, align = 'left', width = 0 } = {}) => {
    let actualSize = size;
    while (width && textWidth(value, actualSize) > width - 4 && actualSize > 6) {
      actualSize -= 0.5;
    }
    let px = tx;
    if (align === 'center') px = tx + Math.max(0, (width - textWidth(value, actualSize)) / 2);
    if (align === 'right') px = tx + width - textWidth(value, actualSize) - 4;
    add(`BT ${font(bold, actualSize)} ${px.toFixed(2)} ${ty.toFixed(2)} Td (${pdfText(value)}) Tj ET`);
  };
  const cell = (value, cx, cy, cw, ch, opts = {}) => {
    rect(cx, cy - ch, cw, ch, opts.fill || '');
    text(value, cx + 3, cy - ch + Math.max(5, (ch - (opts.size || 9)) / 2 + 1), { size: opts.size || 9, bold: opts.bold, align: opts.align || 'left', width: cw - 6 });
  };
  const tableRow = (values, cy, opts = {}) => {
    let cx = x;
    values.forEach((item, index) => {
      const width = opts.widths?.[index] || tableWidth / values.length;
      const value = item && typeof item === 'object' ? item.text : item;
      cell(value, cx, cy, width, opts.height || rowH, { ...opts, ...(typeof item === 'object' ? item : {}) });
      cx += width;
    });
  };

  text('LIVRO DIÁRIO - RELATÓRIO DETALHADO', x, y, { bold: true, size: 12, align: 'center', width: tableWidth });
  y -= 32;

  ensure(92);
  tableRow([{ text: 'DADOS DA EMPRESA', bold: true, fill: '0.93 0.93 0.93' }], y, { widths: [tableWidth], height: 15, size: 9 });
  y -= 15;
  ['NOME DA EMPRESA', 'CNPJ: 00.000.000/0001-00', 'Endereço: Rua Exemplo, nº 100 - Belém/PA', 'Telefone/WhatsApp: (91) 99999-9999', 'E-mail: contato@empresa.com'].forEach((label) => {
    tableRow([label], y, { widths: [tableWidth], height: 15, size: 9 });
    y -= 15;
  });
  y -= 20;

  tableRow([`Período: ${period}`], y, { widths: [tableWidth], height: 15, size: 9 });
  y -= 15;
  tableRow([`Data de emissão: ${new Date().toLocaleDateString('pt-BR')}`], y, { widths: [tableWidth], height: 15, size: 9 });
  y -= 26;

  [...groups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0])).forEach(([categoryKey, subgroups]) => {
    const [categoryCode, category] = categoryKey.split('|');
    const orderedSubgroups = [...subgroups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
    const groupRows = orderedSubgroups.flatMap(([, subRows]) => subRows);
    const groupTotal = groupRows.reduce((sum, row) => sum + row.signedValue, 0);
    const needed = 18 + orderedSubgroups.reduce((sum, [, subRows]) => sum + 18 + 18 + subRows.length * 17 + 17, 0) + 44;
    ensure(needed);

    tableRow([{ text: `  ${categoryCode}. ${category}`, bold: true, fill: '0.93 0.93 0.93', size: 11 }], y, { widths: [tableWidth], height: 18 });
    y -= 18;
    const indentX = x + widths[0];
    const innerWidth = tableWidth - widths[0];
    const categoryTop = y;

    orderedSubgroups.forEach(([subcategoryKey, subRows]) => {
      const [subcategoryCode, subcategory] = subcategoryKey.split('|');
      const subtotal = subRows.reduce((sum, row) => sum + row.signedValue, 0);
      cell(`  ${subcategoryCode} ${subcategory}`, indentX, y, innerWidth, 18, { bold: true, size: 10 });
      y -= 18;
      let cx = indentX;
      ['DATA', 'NºLANÇAMENTO', 'HISTÓRICO', 'FLUXO', 'VALOR'].forEach((header, index) => {
        const cw = widths[index + 1];
        cell(header, cx, y, cw, 18, { bold: true, align: 'center', size: 8 });
        cx += cw;
      });
      y -= 18;
      subRows.forEach((row) => {
        cx = indentX;
        [
          { text: dateLabel(row.data), align: 'center' },
          { text: row.numero, align: 'center' },
          { text: row.historico.toUpperCase(), align: 'center' },
          { text: row.fluxoLabel, align: 'center' },
          { text: money(row.signedValue), align: 'center' },
        ].forEach((item, index) => {
          const cw = widths[index + 1];
          cell(item.text, cx, y, cw, 17, { align: item.align, size: 8 });
          cx += cw;
        });
        y -= 17;
      });
      cell(`  SALDO - ${subcategory}`, indentX, y, innerWidth - widths[5], 17, { size: 9 });
      cell(money(subtotal), indentX + innerWidth - widths[5], y, widths[5], 17, { align: 'center', size: 9 });
      y -= 17;
    });

    rect(x, y, widths[0], categoryTop - y);
    cell('  SALDO', x, y, tableWidth - widths[5], 18, { fill: '0.99 0.89 0.82', bold: true, size: 10 });
    cell(money(groupTotal), x + tableWidth - widths[5], y, widths[5], 18, { fill: '0.99 0.89 0.82', bold: true, align: 'center', size: 10 });
    y -= 44;
  });

  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };
  const pageIds = [];
  const contentIds = [];
  pages.forEach((commands) => {
    const stream = commands.join('\n');
    contentIds.push(addObject(`<< /Length ${pdfBytesFromString(stream).length} >>\nstream\n${stream}\nendstream`));
    pageIds.push(0);
  });
  const fontId = addObject('<< /F1 << /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >> >>');
  const pagesId = addObject('');
  pageIds.forEach((_, index) => {
    pageIds[index] = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font ${fontId} 0 R >> /Contents ${contentIds[index]} 0 R >>`);
  });
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  const chunks = [pdfBytesFromString('%PDF-1.4\n')];
  const offsets = [0];
  let length = chunks[0].length;
  objects.forEach((body, index) => {
    offsets.push(length);
    const chunk = pdfBytesFromString(`${index + 1} 0 obj\n${body}\nendobj\n`);
    chunks.push(chunk);
    length += chunk.length;
  });
  const xrefOffset = length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  xref += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  chunks.push(pdfBytesFromString(xref));

  const blob = new Blob(chunks, { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LIVRO DIÁRIO - RELATÓRIO DETALHADO.pdf';
  link.click();
  URL.revokeObjectURL(url);
}

function downloadBookPdfFluxo() {
  const selection = getDownloadSelection();
  if (!selection) return;
  const { rows, period } = selection;
  const groups = new Map();
  rows.forEach((row) => {
    const categoryKey = `${row.categoriaCode}|${row.categoriaLabel}`;
    const subcategoryKey = `${row.subcategoriaCode}|${row.subcategoriaLabel}`;
    if (!groups.has(categoryKey)) groups.set(categoryKey, new Map());
    const subgroups = groups.get(categoryKey);
    if (!subgroups.has(subcategoryKey)) subgroups.set(subcategoryKey, []);
    subgroups.get(subcategoryKey).push(row);
  });

  const pageWidth = 595;
  const pageHeight = 842;
  const marginX = 10;
  const tableWidth = 575;
  const x = marginX;
  const widths = [35, 58, 84, 200, 66, 66, 66];
  const pages = [[]];
  let page = pages[0];
  const pageTop = 814;
  const pageBottom = 38;
  let y = pageTop;

  const add = (command) => page.push(command);
  const newPage = () => {
    page = [];
    pages.push(page);
    y = pageTop;
  };
  const ensure = (height) => {
    if (y - height < pageBottom) {
      newPage();
      return true;
    }
    return false;
  };
  const font = (bold = false, size = 9) => `${bold ? '/F2' : '/F1'} ${size} Tf`;
  const rect = (rx, ry, rw, rh, fill = '') => {
    if (fill) add(`${fill} rg ${rx} ${ry} ${rw} ${rh} re f 0 0 0 rg`);
    add(`0 0 0 rg 0.7 w ${rx} ${ry} ${rw} ${rh} re S`);
  };
  const timesWidth = {
    ' ': 250, ',': 250, '.': 250, '-': 333, '/': 278, ':': 278,
    '0': 500, '1': 500, '2': 500, '3': 500, '4': 500, '5': 500, '6': 500, '7': 500, '8': 500, '9': 500,
    A: 722, B: 667, C: 667, D: 722, E: 611, F: 556, G: 722, H: 722, I: 333, J: 389,
    K: 722, L: 611, M: 889, N: 722, O: 722, P: 556, Q: 722, R: 667, S: 556, T: 611,
    U: 722, V: 722, W: 944, X: 722, Y: 722, Z: 611, '°': 400, 'º': 400,
  };
  const baseChar = (char) => char.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace('Ç', 'C').replace('ç', 'c');
  const textWidth = (value, size) => String(value).split('').reduce((sum, char) => {
    const key = timesWidth[char] ? char : baseChar(char);
    return sum + ((timesWidth[key] || 500) * size) / 1000;
  }, 0);
  const text = (value, tx, ty, { bold = false, size = 9, align = 'left', width = 0 } = {}) => {
    const actualSize = size;
    let px = tx;
    if (align === 'center') px = tx + Math.max(0, (width - textWidth(value, actualSize)) / 2);
    if (align === 'right') px = tx + width - textWidth(value, actualSize) - 4;
    add(`BT ${font(bold, actualSize)} ${px.toFixed(2)} ${ty.toFixed(2)} Td (${pdfText(value)}) Tj ET`);
  };
  const cell = (value, cx, cy, cw, ch, opts = {}) => {
    rect(cx, cy - ch, cw, ch, opts.fill || '');
    text(value, cx + 4, cy - ch + Math.max(4, (ch - (opts.size || 9)) / 2 + 1), {
      size: opts.size || 9,
      bold: opts.bold,
      align: opts.align || 'left',
      width: cw - 8,
    });
  };
  const entradaValue = (value) => Math.max(value, 0);
  const saidaValue = (value) => Math.abs(Math.min(value, 0));
  const formatEntrada = (value) => (value > 0 ? money(value) : '-');
  const formatSaida = (value) => (value > 0 ? money(value) : '-');
  const formatSaldo = (value) => money(value);
  const saldoFill = (value) => (value < 0 ? '0.96 0.78 0.78' : '0.851 0.918 0.827');
  const orderedGroups = [...groups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
  const pdfCompanyRows = [
    ['Razão social', state.company.razaoSocial],
    ['Nome fantasia', state.company.nomeFantasia],
    ['CNPJ/CPF', state.company.cnpj],
    ['Inscrição estadual', state.company.inscricaoEstadual],
    ['Inscrição municipal', state.company.inscricaoMunicipal],
    ['Endereço', state.company.endereco],
    ['E-mail', state.company.email],
  ];

  cell('DADOS DA EMPRESA', x, y, tableWidth, 16, { bold: true, fill: '0.93 0.93 0.93', size: 9 });
  y -= 16;
  pdfCompanyRows.forEach(([label, value]) => {
    cell(label, x, y, 115, 15, { bold: true, fill: '0.97 0.97 0.97', size: 8 });
    cell(String(value || '-').slice(0, 100), x + 115, y, tableWidth - 115, 15, { size: 8 });
    y -= 15;
  });
  const printedPeriod = period === '-' ? '-' : period.replace(' a ', ' até ');
  const printedDate = new Date().toLocaleDateString('pt-BR');
  cell('PERÍODO DO RELATÓRIO', x, y, tableWidth, 16, { bold: true, fill: '0.93 0.93 0.93', size: 9 });
  y -= 16;
  cell('Período', x, y, 115, 15, { bold: true, fill: '0.97 0.97 0.97', size: 8 });
  cell(printedPeriod, x + 115, y, tableWidth - 115, 15, { size: 8 });
  y -= 15;
  cell('Data de impressão', x, y, 115, 15, { bold: true, fill: '0.97 0.97 0.97', size: 8 });
  cell(printedDate, x + 115, y, tableWidth - 115, 15, { size: 8 });
  y -= 15;
  y -= 12;

  orderedGroups.forEach(([categoryKey, subgroups]) => {
    const [categoryCode, category] = categoryKey.split('|');
    const orderedSubgroups = [...subgroups.entries()].sort(([a], [b]) => Number(a.split('|')[0]) - Number(b.split('|')[0]));
    const groupRows = orderedSubgroups.flatMap(([, subRows]) => subRows);
    const categoryEntrada = groupRows.reduce((sum, row) => sum + entradaValue(row.signedValue), 0);
    const categorySaida = groupRows.reduce((sum, row) => sum + saidaValue(row.signedValue), 0);
    const categorySaldo = categoryEntrada - categorySaida;
    const indentX = x + widths[0];
    const innerWidth = tableWidth - widths[0];
    let categoryTop = null;

    const closeCategoryRail = () => {
      if (categoryTop !== null && categoryTop > y) rect(x, y, widths[0], categoryTop - y);
      categoryTop = null;
    };
    const drawCategoryHeader = (continuation = false) => {
      cell(`${categoryCode}. ${category}${continuation ? ' - CONTINUAÇÃO' : ''}`, x, y, tableWidth, 16, {
        bold: true,
        fill: continuation ? '0.96 0.96 0.96' : '',
        size: 9,
      });
      y -= 16;
      categoryTop = y;
    };
    const drawColumnHeader = () => {
      let cx = indentX;
      ['DATA', 'NºLANÇAMENTO', 'HISTÓRICO', 'ENTRADA', 'SAÍDA', 'SALDO'].forEach((header, index) => {
        const cw = widths[index + 1];
        cell(header, cx, y, cw, 16, { bold: true, align: 'center', fill: '0.82 0.82 0.82', size: 9 });
        cx += cw;
      });
      y -= 16;
    };
    const continueCategory = (subcategoryCode = '', subcategory = '') => {
      closeCategoryRail();
      newPage();
      drawCategoryHeader(true);
      if (subcategory) {
        cell(`${subcategoryCode} ${subcategory} - CONTINUAÇÃO`, indentX, y, innerWidth, 16, {
          bold: true,
          fill: '0.96 0.96 0.96',
          size: 9,
        });
        y -= 16;
        drawColumnHeader();
      }
    };

    if (ensure(16 + 16 + 16 + 17 + 16 + 18)) drawCategoryHeader(true);
    else drawCategoryHeader(false);

    orderedSubgroups.forEach(([subcategoryKey, subRows]) => {
      const [subcategoryCode, subcategory] = subcategoryKey.split('|');
      const entradaTotal = subRows.reduce((sum, row) => sum + entradaValue(row.signedValue), 0);
      const saidaTotal = subRows.reduce((sum, row) => sum + saidaValue(row.signedValue), 0);
      const saldoTotal = entradaTotal - saidaTotal;

      if (y - (16 + 16 + 17 + 16 + 18) < pageBottom) continueCategory();
      cell(`${subcategoryCode} ${subcategory}`, indentX, y, innerWidth, 16, { bold: true, size: 9 });
      y -= 16;
      drawColumnHeader();

      subRows.forEach((row) => {
        if (y - (17 + 16 + 18) < pageBottom) continueCategory(subcategoryCode, subcategory);
        let cx = indentX;
        const rowFill = '';
        [
          { text: dateLabel(row.data), align: 'center' },
          { text: row.numero, align: 'center' },
          { text: row.historico.toUpperCase(), align: 'left' },
          { text: formatEntrada(entradaValue(row.signedValue)), align: 'center' },
          { text: formatSaida(saidaValue(row.signedValue)), align: 'center' },
          { text: '', align: 'center' },
        ].forEach((item, index) => {
          const cw = widths[index + 1];
          cell(item.text, cx, y, cw, 17, { align: item.align, fill: rowFill, size: 9 });
          cx += cw;
        });
        y -= 17;
      });

      cell(`TOTAL - ${subcategory}`, indentX, y, widths[1] + widths[2] + widths[3], 16, { bold: true, size: 9 });
      cell(formatEntrada(entradaTotal), indentX + widths[1] + widths[2] + widths[3], y, widths[4], 16, { align: 'center', size: 9 });
      cell(formatSaida(saidaTotal), indentX + widths[1] + widths[2] + widths[3] + widths[4], y, widths[5], 16, { align: 'center', size: 9 });
      cell(formatSaldo(saldoTotal), indentX + widths[1] + widths[2] + widths[3] + widths[4] + widths[5], y, widths[6], 16, { align: 'center', size: 9 });
      y -= 16;
    });

    if (y - 18 < pageBottom) continueCategory();
    closeCategoryRail();
    const totalFill = saldoFill(categorySaldo);
    cell(`TOTAL - ${category}`, x, y, widths[0] + widths[1] + widths[2] + widths[3], 18, { fill: totalFill, bold: true, size: 9 });
    cell(formatEntrada(categoryEntrada), x + widths[0] + widths[1] + widths[2] + widths[3], y, widths[4], 18, { fill: totalFill, bold: true, align: 'center', size: 9 });
    cell(formatSaida(categorySaida), x + widths[0] + widths[1] + widths[2] + widths[3] + widths[4], y, widths[5], 18, { fill: totalFill, bold: true, align: 'center', size: 9 });
    cell(formatSaldo(categorySaldo), x + widths[0] + widths[1] + widths[2] + widths[3] + widths[4] + widths[5], y, widths[6], 18, { fill: totalFill, bold: true, align: 'center', size: 9 });
    y -= 26;
  });

  if (!orderedGroups.length) {
    cell('Nenhum lançamento encontrado para o período informado.', x, y, tableWidth, 18, { bold: true, align: 'center', size: 9 });
  }

  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };
  const pageIds = [];
  const contentIds = [];
  pages.forEach((commands) => {
    const stream = commands.join('\n');
    contentIds.push(addObject(`<< /Length ${pdfBytesFromString(stream).length} >>\nstream\n${stream}\nendstream`));
    pageIds.push(0);
  });
  const fontId = addObject('<< /F1 << /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >> >>');
  const pagesId = addObject('');
  pageIds.forEach((_, index) => {
    pageIds[index] = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font ${fontId} 0 R >> /Contents ${contentIds[index]} 0 R >>`);
  });
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  const chunks = [pdfBytesFromString('%PDF-1.4\n')];
  const offsets = [0];
  let length = chunks[0].length;
  objects.forEach((body, index) => {
    offsets.push(length);
    const chunk = pdfBytesFromString(`${index + 1} 0 obj\n${body}\nendobj\n`);
    chunks.push(chunk);
    length += chunk.length;
  });
  const xrefOffset = length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  xref += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  chunks.push(pdfBytesFromString(xref));

  const blob = new Blob(chunks, { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LIVRO DIÁRIO - FLUXO DETALHADO.pdf';
  link.click();
  URL.revokeObjectURL(url);
}

function init() {
  document.body.dataset.activeView = state.activeView;
  updateActiveCompanySidebar();
  populateFluxo();
  $$('.nav-item, .content-header .btn-primary').forEach((button) => button.addEventListener('click', () => switchView(button.dataset.view)));
  $('#fluxo').addEventListener('change', (event) => {
    state.entry.fluxo = event.target.value;
    state.entry.rule = null;
    state.entry.availableAccount = '';
    $('#origem').textContent = 'Selecione';
    $('#destino').textContent = 'Selecione';
    updateAutoFields();
  });
  $('#data').addEventListener('input', (event) => {
    state.entry.data = event.target.value;
    updateAutoFields();
  });
  $('#valor').addEventListener('input', (event) => {
    state.entry.valor = event.target.value;
    updateAutoFields();
  });
  $('#valor').addEventListener('blur', formatValueField);
  $('#valor').addEventListener('change', formatValueField);
  $('#valor').addEventListener('focusout', formatValueField);
  $('#historico').addEventListener('input', (event) => {
    event.target.value = limitHistory(event.target.value);
    state.entry.historico = event.target.value;
  });
  $('#origem').addEventListener('click', () => renderMenu('origem'));
  $('#destino').addEventListener('click', () => renderMenu('destino'));
  $('#limpar').addEventListener('click', clearEntry);
  $('#adicionar').addEventListener('click', addLaunch);
  $('#baixar-pdf').addEventListener('click', downloadBookPdfFluxo);
  $('#baixar-excel').addEventListener('click', downloadPartidasExcel);
  $('#download-start').addEventListener('change', renderDownloadPreview);
  $('#download-end').addEventListener('change', renderDownloadPreview);
  $('#download-category').addEventListener('change', renderDownloadPreview);
  $('#download-subcategory').addEventListener('change', renderDownloadPreview);
  renderMetrics();
  renderTables();
}

init();

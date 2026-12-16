/**
 * Complete 6 UN Official Languages localization for Antigravity+ (Codex, Claude, UI Studio, General+)
 * Languages: English (en), Russian (ru), Chinese (zh), Spanish (es), French (fr), Arabic (ar)
 */

export type UnLangCode = 'en' | 'ru' | 'zh' | 'es' | 'fr' | 'ar';

export const UN_LANGUAGES: ReadonlyArray<{ code: UnLangCode; label: string; native: string; rtl?: boolean }> = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'ru', label: 'Russian', native: 'Русский' },
  { code: 'zh', label: 'Chinese', native: '中文 (简体)' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'ar', label: 'Arabic', native: 'العربية', rtl: true },
];

export type I18nKey =
  | 'langLabel'
  | 'langHint'
  | 'welcome'
  | 'newChat'
  | 'projects'
  | 'recent'
  | 'chooseProject'
  | 'files'
  | 'plugins'
  | 'searchProjects'
  | 'searchFiles'
  | 'searchPlugins'
  | 'newProject'
  | 'createProject'
  | 'projectName'
  | 'sourceFolders'
  | 'addFolder'
  | 'cancel'
  | 'browseAll'
  | 'connectPlugins'
  | 'fullAccess'
  | 'chat'
  | 'work'
  | 'fiveHourLimit'
  | 'weeklyLimit'
  | 'leftPct'
  | 'resourceSource'
  | 'manageUsage'
  | 'updateAvailable'
  | 'geminiModels'
  | 'claudeGptModels'
  | 'codeReview'
  | 'quotasLimits'
  | 'settingsStudio'
  | 'maps'
  | 'effort'
  | 'faster'
  | 'smarter'
  | 'iconsTab'
  | 'emojiTab'
  | 'searchIcons'
  | 'searchEmojis'
  | 'modelHeader'
  | 'paidPlan'
  | 'upgradeForAccess'
  | 'viewUsage'
  | 'upgrade'
  | 'permTitle'
  | 'permLearnMore'
  | 'permAskTitle'
  | 'permAskDesc'
  | 'permAutoTitle'
  | 'permAutoDesc'
  | 'permFullTitle'
  | 'permFullDesc'
  | 'orchestrator'
  | 'thisComputer'
  | 'workWithoutProject'
  | 'switchUi'
  | 'currentSession'
  | 'resetsAt';

const DICT: Record<UnLangCode, Record<I18nKey, string>> = {
  en: {
    langLabel: 'Interface Language',
    langHint: 'Applies to Antigravity+ settings, Codex UI, Claude UI, and popovers',
    welcome: 'What should we work on?',
    newChat: 'New chat',
    projects: 'Projects',
    recent: 'Recent',
    chooseProject: 'Choose project',
    files: 'Files',
    plugins: 'Plugins',
    searchProjects: 'Search projects',
    searchFiles: 'Search project files...',
    searchPlugins: 'Search plugins...',
    newProject: 'New project',
    createProject: 'Create project',
    projectName: 'Project name',
    sourceFolders: 'Source folders',
    addFolder: 'Add',
    cancel: 'Cancel',
    browseAll: 'Browse all',
    connectPlugins: 'Connect plugins',
    fullAccess: 'Full access',
    chat: 'Chat',
    work: 'Work',
    fiveHourLimit: '5-hour limit',
    weeklyLimit: 'Weekly limit',
    leftPct: '{n}% left',
    resourceSource: 'Resource source: {src}',
    manageUsage: 'Manage usage',
    updateAvailable: 'Update available',
    geminiModels: 'Gemini Models',
    claudeGptModels: 'Claude and GPT Models',
    codeReview: 'Code review',
    quotasLimits: 'Quotas & limits',
    settingsStudio: 'Settings & UI Studio',
    maps: 'Maps',
    effort: 'Effort',
    faster: 'Faster',
    smarter: 'Smarter',
    iconsTab: 'Icons',
    emojiTab: 'Emoji',
    searchIcons: 'Search icons',
    searchEmojis: 'Search emojis',
    modelHeader: 'Model',
    paidPlan: 'Paid plan',
    upgradeForAccess: 'Upgrade for access',
    viewUsage: 'View Usage',
    upgrade: 'Upgrade',
    permTitle: 'How should ChatGPT actions be approved?',
    permLearnMore: 'Learn more',
    permAskTitle: 'Ask for approval',
    permAskDesc: 'Always ask to edit external files and use the internet',
    permAutoTitle: 'Approve for me',
    permAutoDesc: 'Only ask for actions detected as potentially unsafe',
    permFullTitle: 'Full access',
    permFullDesc: 'Unrestricted access to the internet and any file on your computer',
    orchestrator: 'Orchestrator',
    thisComputer: 'This computer',
    workWithoutProject: 'Work without a project',
    switchUi: 'Interface',
    currentSession: 'Current session',
    resetsAt: 'Resets {t}',
  },
  ru: {
    langLabel: 'Язык интерфейса',
    langHint: 'Применяется к настройкам Antigravity+, Codex UI, Claude UI и поповерам',
    welcome: 'Над чем поработаем?',
    newChat: 'Новый чат',
    projects: 'Проекты',
    recent: 'Недавние',
    chooseProject: 'Выбрать проект',
    files: 'Файлы',
    plugins: 'Плагины',
    searchProjects: 'Поиск проектов',
    searchFiles: 'Поиск файлов проекта...',
    searchPlugins: 'Поиск плагинов...',
    newProject: 'Новый проект',
    createProject: 'Создать проект',
    projectName: 'Название проекта',
    sourceFolders: 'Исходные папки',
    addFolder: 'Добавить',
    cancel: 'Отмена',
    browseAll: 'Смотреть все',
    connectPlugins: 'Подключить плагины',
    fullAccess: 'Полный доступ',
    chat: 'Чат',
    work: 'Работа',
    fiveHourLimit: '5-часовой лимит',
    weeklyLimit: 'Недельный лимит',
    leftPct: 'Осталось {n}%',
    resourceSource: 'Источник ресурсов: {src}',
    manageUsage: 'Управление лимитами',
    updateAvailable: 'Доступно обновление',
    geminiModels: 'Gemini Models',
    claudeGptModels: 'Claude and GPT Models',
    codeReview: 'Проверка кода',
    quotasLimits: 'Квоты и лимиты',
    settingsStudio: 'Настройки и UI Studio',
    maps: 'Карты',
    effort: 'Уровень размышления',
    faster: 'Быстрее',
    smarter: 'Умнее',
    iconsTab: 'Иконки',
    emojiTab: 'Эмодзи',
    searchIcons: 'Поиск иконок',
    searchEmojis: 'Поиск эмодзи',
    modelHeader: 'Model',
    paidPlan: 'Paid plan',
    upgradeForAccess: 'Upgrade for access',
    viewUsage: 'View Usage',
    upgrade: 'Upgrade',
    permTitle: 'Как подтверждать действия ChatGPT?',
    permLearnMore: 'Подробнее',
    permAskTitle: 'Запрашивать разрешение',
    permAskDesc: 'Всегда запрашивать разрешение перед изменением внешних файлов и использованием интернета',
    permAutoTitle: 'Подтверждать за меня',
    permAutoDesc: 'Запрашивать подтверждение только для потенциально небезопасных действий',
    permFullTitle: 'Полный доступ',
    permFullDesc: 'Неограниченный доступ к интернету и любым файлам на вашем компьютере',
    orchestrator: 'Orchestrator',
    thisComputer: 'Этот компьютер',
    workWithoutProject: 'Работать без проекта',
    switchUi: 'Интерфейс',
    currentSession: 'Текущая сессия',
    resetsAt: 'Сброс в {t}',
  },
  zh: {
    langLabel: '界面语言',
    langHint: '应用于 Antigravity+ 设置、Codex UI、Claude UI 与弹窗',
    welcome: '今天想做什么？',
    newChat: '新对话',
    projects: '项目',
    recent: '最近',
    chooseProject: '选择项目',
    files: '文件',
    plugins: '插件',
    searchProjects: '搜索项目',
    searchFiles: '搜索项目文件...',
    searchPlugins: '搜索插件...',
    newProject: '新建项目',
    createProject: '创建项目',
    projectName: '项目名称',
    sourceFolders: '源文件夹',
    addFolder: '添加',
    cancel: '取消',
    browseAll: '浏览全部',
    connectPlugins: '连接插件',
    fullAccess: '完全访问',
    chat: '对话',
    work: '工作',
    fiveHourLimit: '5小时限额',
    weeklyLimit: '每周限额',
    leftPct: '剩余 {n}%',
    resourceSource: '资源来源：{src}',
    manageUsage: '管理用量',
    updateAvailable: '有可用更新',
    geminiModels: 'Gemini Models',
    claudeGptModels: 'Claude and GPT Models',
    codeReview: '代码审查',
    quotasLimits: '配额与限额',
    settingsStudio: '设置与 UI Studio',
    maps: '地图',
    effort: '思考深度',
    faster: '更快',
    smarter: '更强',
    iconsTab: '图标',
    emojiTab: '表情',
    searchIcons: '搜索图标',
    searchEmojis: '搜索表情',
    modelHeader: '模型',
    paidPlan: '付费计划',
    upgradeForAccess: '升级以获取访问权限',
    viewUsage: '查看用量',
    upgrade: '升级',
    permTitle: '如何批准 ChatGPT 操作？',
    permLearnMore: '了解更多',
    permAskTitle: '请求批准',
    permAskDesc: '在编辑外部文件和使用互联网前始终请求批准',
    permAutoTitle: '代我批准',
    permAutoDesc: '仅对检测到可能不安全的操作请求确认',
    permFullTitle: '完全访问',
    permFullDesc: '无限制访问互联网以及计算机上的任何文件',
    orchestrator: 'Orchestrator',
    thisComputer: '此电脑',
    workWithoutProject: '不使用项目',
    switchUi: '界面',
    currentSession: '当前会话',
    resetsAt: '重置于 {t}',
  },
  es: {
    langLabel: 'Idioma de interfaz',
    langHint: 'Se aplica a ajustes de Antigravity+, Codex UI, Claude UI y menús',
    welcome: '¿En qué trabajamos?',
    newChat: 'Nuevo chat',
    projects: 'Proyectos',
    recent: 'Recientes',
    chooseProject: 'Elegir proyecto',
    files: 'Archivos',
    plugins: 'Complementos',
    searchProjects: 'Buscar proyectos',
    searchFiles: 'Buscar archivos del proyecto...',
    searchPlugins: 'Buscar complementos...',
    newProject: 'Nuevo proyecto',
    createProject: 'Crear proyecto',
    projectName: 'Nombre del proyecto',
    sourceFolders: 'Carpetas de origen',
    addFolder: 'Añadir',
    cancel: 'Cancelar',
    browseAll: 'Ver todo',
    connectPlugins: 'Conectar complementos',
    fullAccess: 'Acceso total',
    chat: 'Chat',
    work: 'Trabajo',
    fiveHourLimit: 'Límite de 5 horas',
    weeklyLimit: 'Límite semanal',
    leftPct: 'Queda {n}%',
    resourceSource: 'Fuente de recursos: {src}',
    manageUsage: 'Gestionar uso',
    updateAvailable: 'Actualización disponible',
    geminiModels: 'Gemini Models',
    claudeGptModels: 'Claude and GPT Models',
    codeReview: 'Revisión de código',
    quotasLimits: 'Cuotas y límites',
    settingsStudio: 'Ajustes y UI Studio',
    maps: 'Mapas',
    effort: 'Esfuerzo',
    faster: 'Más rápido',
    smarter: 'Más inteligente',
    iconsTab: 'Iconos',
    emojiTab: 'Emoji',
    searchIcons: 'Buscar iconos',
    searchEmojis: 'Buscar emojis',
    modelHeader: 'Modelo',
    paidPlan: 'Plan de pago',
    upgradeForAccess: 'Actualizar para acceder',
    viewUsage: 'Ver uso',
    upgrade: 'Actualizar',
    permTitle: '¿Cómo deben aprobarse las acciones de ChatGPT?',
    permLearnMore: 'Más información',
    permAskTitle: 'Pedir aprobación',
    permAskDesc: 'Preguntar siempre antes de editar archivos externos y usar internet',
    permAutoTitle: 'Aprobar por mí',
    permAutoDesc: 'Solo preguntar por acciones detectadas como potencialmente inseguras',
    permFullTitle: 'Acceso total',
    permFullDesc: 'Acceso sin restricciones a internet y a cualquier archivo de tu ordenador',
    orchestrator: 'Orchestrator',
    thisComputer: 'Este equipo',
    workWithoutProject: 'Trabajar sin proyecto',
    switchUi: 'Interfaz',
    currentSession: 'Sesión actual',
    resetsAt: 'Se restablece a las {t}',
  },
  fr: {
    langLabel: 'Langue de l’interface',
    langHint: 'S’applique aux paramètres Antigravity+, Codex UI, Claude UI et menus',
    welcome: 'Sur quoi travaillons-nous ?',
    newChat: 'Nouveau chat',
    projects: 'Projets',
    recent: 'Récents',
    chooseProject: 'Choisir un projet',
    files: 'Fichiers',
    plugins: 'Extensions',
    searchProjects: 'Rechercher des projets',
    searchFiles: 'Rechercher des fichiers...',
    searchPlugins: 'Rechercher des extensions...',
    newProject: 'Nouveau projet',
    createProject: 'Créer un projet',
    projectName: 'Nom du projet',
    sourceFolders: 'Dossiers sources',
    addFolder: 'Ajouter',
    cancel: 'Annuler',
    browseAll: 'Tout parcourir',
    connectPlugins: 'Connecter des extensions',
    fullAccess: 'Accès complet',
    chat: 'Chat',
    work: 'Travail',
    fiveHourLimit: 'Limite 5 heures',
    weeklyLimit: 'Limite hebdomadaire',
    leftPct: '{n}% restant',
    resourceSource: 'Source : {src}',
    manageUsage: 'Gérer l’utilisation',
    updateAvailable: 'Mise à jour disponible',
    geminiModels: 'Gemini Models',
    claudeGptModels: 'Claude and GPT Models',
    codeReview: 'Revue de code',
    quotasLimits: 'Quotas et limites',
    settingsStudio: 'Paramètres et UI Studio',
    maps: 'Cartes',
    effort: 'Effort',
    faster: 'Plus rapide',
    smarter: 'Plus précis',
    iconsTab: 'Icônes',
    emojiTab: 'Emoji',
    searchIcons: 'Rechercher des icônes',
    searchEmojis: 'Rechercher des emojis',
    modelHeader: 'Modèle',
    paidPlan: 'Offre payante',
    upgradeForAccess: 'Mettre à niveau',
    viewUsage: 'Voir l’utilisation',
    upgrade: 'Mettre à niveau',
    permTitle: 'Comment approuver les actions de ChatGPT ?',
    permLearnMore: 'En savoir plus',
    permAskTitle: 'Demander une autorisation',
    permAskDesc: 'Toujours demander avant de modifier des fichiers externes ou d’utiliser Internet',
    permAutoTitle: 'Approuver pour moi',
    permAutoDesc: 'Demander uniquement pour les actions potentiellement risquées',
    permFullTitle: 'Accès complet',
    permFullDesc: 'Accès illimité à Internet et à tous les fichiers de votre ordinateur',
    orchestrator: 'Orchestrator',
    thisComputer: 'Cet ordinateur',
    workWithoutProject: 'Travailler sans projet',
    switchUi: 'Interface',
    currentSession: 'Session en cours',
    resetsAt: 'Réinitialisation à {t}',
  },
  ar: {
    langLabel: 'لغة الواجهة',
    langHint: 'تُطبّق على إعدادات Antigravity+ وواجهات Codex وClaude والقوائم',
    welcome: 'على ماذا نعمل اليوم؟',
    newChat: 'محادثة جديدة',
    projects: 'المشاريع',
    recent: 'الأخيرة',
    chooseProject: 'اختر مشروعاً',
    files: 'الملفات',
    plugins: 'الإضافات',
    searchProjects: 'ابحث في المشاريع',
    searchFiles: 'ابحث في ملفات المشروع...',
    searchPlugins: 'ابحث في الإضافات...',
    newProject: 'مشروع جديد',
    createProject: 'إنشاء مشروع',
    projectName: 'اسم المشروع',
    sourceFolders: 'مجلدات المصدر',
    addFolder: 'إضافة',
    cancel: 'إلغاء',
    browseAll: 'تصفح الكل',
    connectPlugins: 'ربط الإضافات',
    fullAccess: 'وصول كامل',
    chat: 'دردشة',
    work: 'عمل',
    fiveHourLimit: 'حد 5 ساعات',
    weeklyLimit: 'الحد الأسبوعي',
    leftPct: 'المتبقي {n}%',
    resourceSource: 'مصدر الموارد: {src}',
    manageUsage: 'إدارة الاستخدام',
    updateAvailable: 'يتوفر تحديث',
    geminiModels: 'Gemini Models',
    claudeGptModels: 'Claude and GPT Models',
    codeReview: 'مراجعة الكود',
    quotasLimits: 'الحصص والحدود',
    settingsStudio: 'الإعدادات و UI Studio',
    maps: 'الخرائط',
    effort: 'مستوى التفكير',
    faster: 'أسرع',
    smarter: 'أذكى',
    iconsTab: 'أيقونات',
    emojiTab: 'رموز',
    searchIcons: 'ابحث عن أيقونات',
    searchEmojis: 'ابحث عن رموز',
    modelHeader: 'النموذج',
    paidPlan: 'خطة مدفوعة',
    upgradeForAccess: 'الترقية للوصول',
    viewUsage: 'عرض الاستخدام',
    upgrade: 'ترقية',
    permTitle: 'كيف يجب الموافقة على إجراءات ChatGPT؟',
    permLearnMore: 'معرفة المزيد',
    permAskTitle: 'طلب الموافقة',
    permAskDesc: 'السؤال دائماً قبل تعديل الملفات الخارجية واستخدام الإنترنت',
    permAutoTitle: 'الموافقة نيابةً عني',
    permAutoDesc: 'السؤال فقط عن الإجراءات التي يُحتمل أن تكون غير آمنة',
    permFullTitle: 'وصول كامل',
    permFullDesc: 'وصول غير مقيد إلى الإنترنت وأي ملف على جهازك',
    orchestrator: 'Orchestrator',
    thisComputer: 'هذا الكمبيوتر',
    workWithoutProject: 'العمل بدون مشروع',
    switchUi: 'الواجهة',
    currentSession: 'الجلسة الحالية',
    resetsAt: 'إعادة التعيين {t}',
  },
};

const STORAGE_KEY = 'agy-plus-lang';

export function getActiveLang(): UnLangCode {
  try {
    const saved = window.localStorage?.getItem(STORAGE_KEY) as UnLangCode | null;
    if (saved && saved in DICT) return saved;
  } catch {}
  try {
    const nav = (navigator.language || 'en').slice(0, 2).toLowerCase() as UnLangCode;
    if (nav in DICT) return nav;
  } catch {}
  return 'ru';
}

export function setActiveLang(code: UnLangCode): void {
  if (!(code in DICT)) return;
  try { window.localStorage?.setItem(STORAGE_KEY, code); } catch {}
  try {
    document.documentElement.dataset.agyLang = code;
    document.documentElement.dataset.agyDir = code === 'ar' ? 'rtl' : 'ltr';
  } catch {}
}

export function t(key: I18nKey, vars?: Record<string, string | number>): string {
  const lang = getActiveLang();
  let text = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

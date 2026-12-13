import type { LanguageCode } from '../types';

export interface TranslationBundle {
  navChat: string;
  navStudio: string;
  navMemory: string;
  navDashboard: string;
  skillsBtn: string;
  signIn: string;
  signOut: string;
  newChat: string;
  conversations: string;
  chatPlaceholder: string;
  send: string;
  voiceChat: string;
  memoryTip: string;
  memoryTitle: string;
  memorySubtitle: string;
  memoryUsedLabel: string;
  addMemoryPlaceholder: string;
  addMemoryBtn: string;
  clearAllMemories: string;
  exportPdf: string;
  exportCsv: string;
  studioTitle: string;
  studioSubtitle: string;
  generateImage: string;
  generateVideo: string;
  galleryTitle: string;
  downloadMedia: string;
  dashboardTitle: string;
  dashboardSubtitle: string;
  plansTitle: string;
  monthlyPrice: string;
  yearlyPrice: string;
  subscribeNow: string;
  activePlan: string;
  cancelPlan: string;
  paymentHistory: string;
  storageAnalytics: string;
  settingsTitle: string;
  darkMode: string;
  languageLabel: string;
  pushReminders: string;
  testReminder: string;
  authTitle: string;
  authSubtitle: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    navChat: 'DETON 1 Chat',
    navStudio: 'Studio & Gallery',
    navMemory: 'Memory Bank',
    navDashboard: 'Dashboard',
    skillsBtn: 'Skills & Instructions',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    newChat: 'New Chat',
    conversations: 'Conversations',
    chatPlaceholder: 'Ask DETON 1 anything, or include @addinmemory to save a long-term note...',
    send: 'Send',
    voiceChat: 'Voice Chat',
    memoryTip: 'Tip: Include @addinmemory followed by a preference or fact to store it permanently.',
    memoryTitle: 'Memory Bank',
    memorySubtitle: 'Long-term preferences and context retained by DETON 1 within your 10 MB personal vault.',
    memoryUsedLabel: 'Vault Capacity Used',
    addMemoryPlaceholder: 'Add a permanent preference, project rule, or fact for DETON 1...',
    addMemoryBtn: 'Save Memory',
    clearAllMemories: 'Clear All',
    exportPdf: 'Download PDF',
    exportCsv: 'Download CSV',
    studioTitle: 'Media Studio & Gallery',
    studioSubtitle: 'Generate high-resolution images and AI videos with DETON 1, then download them anytime.',
    generateImage: 'Generate Image',
    generateVideo: 'Generate Video',
    galleryTitle: 'Media Gallery',
    downloadMedia: 'Download',
    dashboardTitle: 'Account Dashboard',
    dashboardSubtitle: 'Manage your AlterAi membership, inspect storage analytics, and customize workspace settings.',
    plansTitle: 'Membership Plans',
    monthlyPrice: '$199 / month',
    yearlyPrice: '$599 / year',
    subscribeNow: 'Subscribe',
    activePlan: 'Active Plan',
    cancelPlan: 'Cancel Renewal',
    paymentHistory: 'Payment History',
    storageAnalytics: 'Storage Analytics',
    settingsTitle: 'Workspace Settings',
    darkMode: 'Dark Mode',
    languageLabel: 'Interface Language',
    pushReminders: 'Renewal Push Reminders',
    testReminder: 'Send Test Reminder',
    authTitle: 'Sign in to AlterAi',
    authSubtitle: 'Sync your DETON 1 chat history, 10 MB Memory Bank, gallery, and membership across sessions.',
  },
  es: {
    navChat: 'Chat DETON 1',
    navStudio: 'Estudio y Galería',
    navMemory: 'Banco de Memoria',
    navDashboard: 'Panel',
    skillsBtn: 'Habilidades e Instrucciones',
    signIn: 'Iniciar Sesión',
    signOut: 'Cerrar Sesión',
    newChat: 'Nuevo Chat',
    conversations: 'Conversaciones',
    chatPlaceholder: 'Pregunta lo que quieras a DETON 1, o usa @addinmemory para guardar un recuerdo...',
    send: 'Enviar',
    voiceChat: 'Chat de Voz',
    memoryTip: 'Consejo: Incluye @addinmemory seguido de una preferencia o dato para guardarlo.',
    memoryTitle: 'Banco de Memoria',
    memorySubtitle: 'Preferencias y contexto a largo plazo retenidos por DETON 1 en tu bóveda de 10 MB.',
    memoryUsedLabel: 'Capacidad Usada',
    addMemoryPlaceholder: 'Agrega una preferencia permanente o regla de proyecto para DETON 1...',
    addMemoryBtn: 'Guardar Memoria',
    clearAllMemories: 'Borrar Todo',
    exportPdf: 'Descargar PDF',
    exportCsv: 'Descargar CSV',
    studioTitle: 'Estudio Multimedia y Galería',
    studioSubtitle: 'Genera imágenes y videos con DETON 1 y descárgalos cuando quieras.',
    generateImage: 'Generar Imagen',
    generateVideo: 'Generar Video',
    galleryTitle: 'Galería Multimedia',
    downloadMedia: 'Descargar',
    dashboardTitle: 'Panel de Cuenta',
    dashboardSubtitle: 'Gestiona tu membresía de AlterAi, analiza el almacenamiento y ajusta tus preferencias.',
    plansTitle: 'Planes de Membresía',
    monthlyPrice: '$199 / mes',
    yearlyPrice: '$599 / año',
    subscribeNow: 'Suscribirse',
    activePlan: 'Plan Activo',
    cancelPlan: 'Cancelar Renovación',
    paymentHistory: 'Historial de Pagos',
    storageAnalytics: 'Analítica de Almacenamiento',
    settingsTitle: 'Ajustes del Espacio',
    darkMode: 'Modo Oscuro',
    languageLabel: 'Idioma de la Interfaz',
    pushReminders: 'Recordatorios de Renovación',
    testReminder: 'Probar Notificación',
    authTitle: 'Inicia sesión en AlterAi',
    authSubtitle: 'Sincroniza tu historial con DETON 1, tu memoria de 10 MB, galería y suscripción.',
  },
  fr: {
    navChat: 'Chat DETON 1',
    navStudio: 'Studio & Galerie',
    navMemory: 'Banque Mémoire',
    navDashboard: 'Tableau de bord',
    skillsBtn: 'Compétences & Instructions',
    signIn: 'Connexion',
    signOut: 'Déconnexion',
    newChat: 'Nouveau Chat',
    conversations: 'Conversations',
    chatPlaceholder: 'Demandez n’importe quoi à DETON 1, ou utilisez @addinmemory pour mémoriser...',
    send: 'Envoyer',
    voiceChat: 'Chat Vocal',
    memoryTip: 'Astuce : Ajoutez @addinmemory suivi d’un fait pour l’enregistrer durablement.',
    memoryTitle: 'Banque Mémoire',
    memorySubtitle: 'Préférences et contexte conservés par DETON 1 dans votre coffre de 10 Mo.',
    memoryUsedLabel: 'Capacité Utilisée',
    addMemoryPlaceholder: 'Ajoutez une préférence ou règle permanente pour DETON 1...',
    addMemoryBtn: 'Enregistrer',
    clearAllMemories: 'Tout Effacer',
    exportPdf: 'Exporter PDF',
    exportCsv: 'Exporter CSV',
    studioTitle: 'Studio Média & Galerie',
    studioSubtitle: 'Générez des images et vidéos avec DETON 1 et téléchargez-les à tout moment.',
    generateImage: 'Générer une Image',
    generateVideo: 'Générer une Vidéo',
    galleryTitle: 'Galerie Média',
    downloadMedia: 'Télécharger',
    dashboardTitle: 'Tableau de Bord',
    dashboardSubtitle: 'Gérez votre abonnement AlterAi, suivez le stockage et configurez vos préférences.',
    plansTitle: 'Offres d’Abonnement',
    monthlyPrice: '199 $ / mois',
    yearlyPrice: '599 $ / an',
    subscribeNow: 'S’abonner',
    activePlan: 'Offre Active',
    cancelPlan: 'Annuler le Renouvellement',
    paymentHistory: 'Historique des Paiements',
    storageAnalytics: 'Analytique de Stockage',
    settingsTitle: 'Paramètres',
    darkMode: 'Mode Sombre',
    languageLabel: 'Langue de l’Interface',
    pushReminders: 'Rappels Push de Renouvellement',
    testReminder: 'Tester la Notification',
    authTitle: 'Connexion à AlterAi',
    authSubtitle: 'Synchronisez vos conversations DETON 1, votre mémoire de 10 Mo et votre abonnement.',
  },
  ja: {
    navChat: 'DETON 1 チャット',
    navStudio: 'スタジオ & ギャラリー',
    navMemory: 'メモリバンク',
    navDashboard: 'ダッシュボード',
    skillsBtn: 'スキルとカスタム指示',
    signIn: 'ログイン',
    signOut: 'ログアウト',
    newChat: '新規チャット',
    conversations: '会話履歴',
    chatPlaceholder: 'DETON 1 に何でも質問するか、@addinmemory を入力して記憶に保存...',
    send: '送信',
    voiceChat: '音声チャット',
    memoryTip: 'ヒント: @addinmemory に続けて好みや情報を入力するとメモリに保存されます。',
    memoryTitle: 'メモリバンク',
    memorySubtitle: '10 MB の個人メモリ枠内で DETON 1 が保持する長期的な設定と記憶です。',
    memoryUsedLabel: '使用容量',
    addMemoryPlaceholder: 'DETON 1 に覚えさせたい好みやルールを入力...',
    addMemoryBtn: 'メモリに保存',
    clearAllMemories: 'すべて削除',
    exportPdf: 'PDF ダウンロード',
    exportCsv: 'CSV ダウンロード',
    studioTitle: 'メディアスタジオ & ギャラリー',
    studioSubtitle: 'DETON 1 で画像や動画を生成し、いつでもダウンロードできます。',
    generateImage: '画像を生成',
    generateVideo: '動画を生成',
    galleryTitle: 'メディアギャラリー',
    downloadMedia: 'ダウンロード',
    dashboardTitle: 'アカウントダッシュボード',
    dashboardSubtitle: 'AlterAi プラン管理、ストレージ分析、表示や言語の設定を行います。',
    plansTitle: 'メンバーシッププラン',
    monthlyPrice: '$199 / 月',
    yearlyPrice: '$599 / 年',
    subscribeNow: '申し込む',
    activePlan: '現在のプラン',
    cancelPlan: '自動更新を停止',
    paymentHistory: 'お支払い履歴',
    storageAnalytics: 'ストレージ分析',
    settingsTitle: 'ワークスペース設定',
    darkMode: 'ダークモード',
    languageLabel: '表示言語',
    pushReminders: '更新プッシュ通知',
    testReminder: '通知テスト送信',
    authTitle: 'AlterAi にログイン',
    authSubtitle: 'DETON 1 の会話履歴、10 MB メモリバンク、ギャラリー、契約情報を同期します。',
  },
  hi: {
    navChat: 'DETON 1 चैट',
    navStudio: 'स्टूडियो और गैलरी',
    navMemory: 'मेमोरी बैंक',
    navDashboard: 'डैशबोर्ड',
    skillsBtn: 'स्किल्स और निर्देश',
    signIn: 'साइन इन',
    signOut: 'साइन आउट',
    newChat: 'नई चैट',
    conversations: 'बातचीत इतिहास',
    chatPlaceholder: 'DETON 1 से कुछ भी पूछें, या @addinmemory लिखकर स्थायी रूप से सेव करें...',
    send: 'भेजें',
    voiceChat: 'वॉइस चैट',
    memoryTip: 'सुझाव: @addinmemory के बाद अपनी पसंद या तथ्य लिखें ताकि DETON 1 उसे याद रखे।',
    memoryTitle: 'मेमोरी बैंक',
    memorySubtitle: 'आपकी 10 MB सीमा के भीतर DETON 1 द्वारा सहेजी गई दीर्घकालिक यादें।',
    memoryUsedLabel: 'उपयोग की गई मेमोरी',
    addMemoryPlaceholder: 'DETON 1 के लिए कोई स्थायी पसंद या नियम जोड़ें...',
    addMemoryBtn: 'मेमोरी सेव करें',
    clearAllMemories: 'सभी हटाएं',
    exportPdf: 'PDF डाउनलोड',
    exportCsv: 'CSV डाउनलोड',
    studioTitle: 'मीडिया स्टूडियो और गैलरी',
    studioSubtitle: 'DETON 1 के साथ इमेज और वीडियो बनाएं और कभी भी डाउनलोड करें।',
    generateImage: 'इमेज बनाएं',
    generateVideo: 'वीडियो बनाएं',
    galleryTitle: 'मीडिया गैलरी',
    downloadMedia: 'डाउनलोड करें',
    dashboardTitle: 'अकाउंट डैशबोर्ड',
    dashboardSubtitle: 'अपनी AlterAi सदस्यता, स्टोरेज एनालिटिक्स और सेटिंग्स प्रबंधित करें।',
    plansTitle: 'सदस्यता प्लान',
    monthlyPrice: '$199 / माह',
    yearlyPrice: '$599 / वर्ष',
    subscribeNow: 'सदस्यता लें',
    activePlan: 'सक्रिय प्लान',
    cancelPlan: 'रिन्यूअल रद्द करें',
    paymentHistory: 'भुगतान इतिहास',
    storageAnalytics: 'स्टोरेज एनालिटिक्स',
    settingsTitle: 'वर्कस्पेस सेटिंग्स',
    darkMode: 'डार्क मोड',
    languageLabel: 'भाषा चुनें',
    pushReminders: 'रिन्यूअल पुश रिमाइंडर',
    testReminder: 'टेस्ट नोटिफिकेशन भेजें',
    authTitle: 'AlterAi में साइन इन करें',
    authSubtitle: 'अपनी DETON 1 चैट, 10 MB मेमोरी बैंक, गैलरी और सब्सक्रिप्शन सिंक करें।',
  },
};

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
];

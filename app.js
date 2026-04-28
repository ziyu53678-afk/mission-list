const { createApp, ref, onMounted, computed, watch } = Vue;

createApp({
    setup() {
        // --- State ---
        const currentView = ref('home');
        const userName = ref(localStorage.getItem('userName') || '旅人');
        const birthDate = ref(localStorage.getItem('birthDate') || '1998-01-01');
        const partnerDate = ref(localStorage.getItem('partnerDate') || '2023-01-01');
        const isDarkMode = ref(localStorage.getItem('darkMode') === 'true');
        const toast = ref(null);

        const missions = ref(JSON.parse(localStorage.getItem('missions_v2') || '[]'));
        const selectedMission = ref(null);
        const currentFilter = ref('all');
        const currentQuote = ref('');

        const newMission = ref({
            title: '',
            description: '',
            isDouble: false,
            isImportant: false,
            status: 'todo'
        });

        const navItems = [
            { id: 'home', icon: 'home', label: '首页' },
            { id: 'list', icon: 'list', label: '清单' },
            { id: 'timeline', icon: 'list-tree', label: '时间轴' },
            { id: 'double', icon: 'heart', label: '我们' }
        ];

        const statusLabels = { todo: '未开始', doing: '进行中', done: '已完成' };
        const statusStyles = {
            todo: 'bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500',
            doing: 'bg-blue-50 text-blue-400 dark:bg-blue-900/20 dark:text-blue-300',
            done: 'bg-amber-50 text-amber-500 dark:bg-amber-900/20 dark:text-amber-300'
        };

        const moods = [
            { id: 'happy', icon: 'smile', label: '开心' },
            { id: 'peace', icon: 'sun', label: '平静' },
            { id: 'nervous', icon: 'wind', label: '紧张' },
            { id: 'unforgettable', icon: 'sparkles', label: '难忘' }
        ];

        const quotes = [
            "人生不是完成清单，而是体验过程",
            "慢慢走，也是在前进",
            "每一个愿望，都值得被温柔对待",
            "时间在走，但你也在变好",
            "在这里，时间是用来浪费在美好事物上的",
            "你已经比昨天更勇敢一点了",
            "如果今天很重要，你会做什么？"
        ];

        const filters = [
            { id: 'all', label: '全部' },
            { id: 'todo', label: '待开启' },
            { id: 'doing', label: '进行中' },
            { id: 'done', label: '已达成' },
            { id: 'double', label: '❤️ 双人' }
        ];

        // --- Computed ---
        const lifeProgress = computed(() => {
            const birth = new Date(birthDate.value);
            const now = new Date();
            const expectedLifeSpan = 85 * 365 * 24 * 60 * 60 * 1000; // 85 years
            const lived = now - birth;
            return Math.min(100, Math.max(0, (lived / expectedLifeSpan * 100).toFixed(1)));
        });

        const remainingDays = computed(() => {
            const birth = new Date(birthDate.value);
            const expectedEnd = new Date(birth.getTime() + 85 * 365 * 24 * 60 * 60 * 1000);
            const now = new Date();
            return Math.max(0, Math.floor((expectedEnd - now) / (1000 * 60 * 60 * 24)));
        });

        const togetherDays = computed(() => {
            const start = new Date(partnerDate.value);
            const now = new Date();
            return Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
        });

        const filteredMissions = computed(() => {
            let list = missions.value;
            if (currentFilter.value === 'double') return list.filter(m => m.isDouble);
            if (currentFilter.value !== 'all') return list.filter(m => m.status === currentFilter.value);
            return list;
        });

        const recentMissions = computed(() => missions.value.slice(0, 3));
        const timelineMissions = computed(() => [...missions.value].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        const doubleMissions = computed(() => missions.value.filter(m => m.isDouble));
        const completedDoubleMissions = computed(() => doubleMissions.value.filter(m => m.status === 'done'));
        const doubleProgress = computed(() => {
            if (doubleMissions.value.length === 0) return 0;
            return Math.round((completedDoubleMissions.value.length / doubleMissions.value.length) * 100);
        });

        // --- Methods ---
        const setView = (view) => {
            currentView.value = view;
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const showToast = (msg) => {
            toast.value = msg;
            setTimeout(() => { toast.value = null; }, 3000);
        };

        const addMission = () => {
            if (!newMission.value.title) return showToast('请输入愿望标题');
            
            const mission = {
                ...newMission.value,
                id: Date.now(),
                createdAt: new Date().toISOString(),
                reflection: '',
                image: null,
                mood: 'peace'
            };

            missions.value.unshift(mission);
            showToast('愿望已存入未来');
            setView('list');
            
            newMission.value = { title: '', description: '', isDouble: false, isImportant: false, status: 'todo' };
        };

        const openDetail = (mission) => {
            selectedMission.value = mission;
        };

        const updateMission = () => {
            if (selectedMission.value && selectedMission.value.status === 'done') {
                triggerConfetti();
            }
            saveData();
        };

        const deleteMission = (id) => {
            if (confirm('确定要删除这段回忆吗？')) {
                missions.value = missions.value.filter(m => m.id !== id);
                selectedMission.value = null;
                showToast('回忆已抹去');
            }
        };

        const handleImageUpload = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                selectedMission.value.image = event.target.result;
                updateMission();
            };
            reader.readAsDataURL(file);
        };

        const triggerConfetti = () => {
            confetti({
                particleCount: 150,
                spread: 100,
                origin: { y: 0.6 },
                colors: ['#fef3c7', '#dcfce7', '#dbeafe', '#fce7f3', '#fbcfe8']
            });
        };

        const toggleDarkMode = () => {
            isDarkMode.value = !isDarkMode.value;
            document.documentElement.classList.toggle('dark', isDarkMode.value);
            localStorage.setItem('darkMode', isDarkMode.value);
        };

        const resetData = () => {
            if (confirm('这将清除所有记录，确定吗？')) {
                localStorage.clear();
                location.reload();
            }
        };

        const saveData = () => {
            localStorage.setItem('missions_v2', JSON.stringify(missions.value));
            localStorage.setItem('userName', userName.value);
            localStorage.setItem('birthDate', birthDate.value);
            localStorage.setItem('partnerDate', partnerDate.value);
        };

        const formatDate = (iso) => {
            if (!iso) return '';
            const d = new Date(iso);
            return `${d.getFullYear()} / ${String(d.getMonth() + 1).padStart(2, '0')} / ${String(d.getDate()).padStart(2, '0')}`;
        };

        const getMoodIcon = (id) => moods.find(m => m.id === id)?.icon || 'sun';

        // --- Lifecycle ---
        onMounted(() => {
            currentQuote.value = quotes[Math.floor(Math.random() * quotes.length)];
            if (isDarkMode.value) document.documentElement.classList.add('dark');
            lucide.createIcons();

            // Default data if empty
            if (missions.value.length === 0) {
                missions.value = [
                    { id: 1, title: '去大理看一次洱海', description: '想在那里的阳光下发呆，听风的声音。', status: 'todo', createdAt: new Date().toISOString(), isDouble: true, isImportant: true },
                    { id: 2, title: '写一本属于自己的书', description: '记录下这些年所有温柔的瞬间。', status: 'doing', createdAt: new Date().toISOString(), isDouble: false, isImportant: false }
                ];
            }
        });

        // Lucide refresh
        watch([currentView, selectedMission, missions], () => {
            setTimeout(() => lucide.createIcons(), 0);
        }, { deep: true });

        watch([userName, birthDate, partnerDate], saveData);

        return {
            currentView, userName, birthDate, partnerDate, isDarkMode, toast,
            missions, selectedMission, currentFilter, currentQuote, newMission,
            navItems, statusLabels, statusStyles, moods, filters,
            lifeProgress, remainingDays, togetherDays, filteredMissions, recentMissions,
            timelineMissions, doubleMissions, completedDoubleMissions, doubleProgress,
            setView, addMission, openDetail, updateMission, deleteMission,
            handleImageUpload, toggleDarkMode, resetData, formatDate, getMoodIcon
        };
    }
}).mount('#app');

class GameManager {
    constructor() {
        this.playerData = this.loadGame() || this.initializeNewGame();
        this.subscribeToEvents();
        this.startIncomeTimer();
        this.startMarketSimulation();
        this.startRandomEvents();
    }

    initializeNewGame() {
        const newGame = {
            money: 10000,
            monthlyIncome: 0,
            level: 1,
            experience: 0,
            achievements: [],
            events: [],
            stocks: this.initializeStockMarket(),
            properties: this.initializeRealEstate(),
            luxuryItems: this.initializeLuxuryItems(),
            bankProducts: this.initializeBankProducts(),
            ownedStocks: [],
            ownedProperties: [],
            capitalHistory: [{ date: new Date(), capital: 10000 }],
            lastSaveTime: new Date().toISOString()
        };
        this.saveGame(newGame);
        return newGame;
    }

    saveGame(data = this.playerData) {
        localStorage.setItem('FinancialGameData', JSON.stringify(data));
        console.log('Игра сохранена (Web)');
    }

    loadGame() {
        const savedData = localStorage.getItem('FinancialGameData');
        if (savedData) {
            const loadedData = JSON.parse(savedData);
            console.log('Игра загружена (Web)');
            return loadedData;
        }
        return null;
    }

    updateMoney(newAmount) {
        this.playerData.money = newAmount;
        this.notifyMoneyChanged();
        this.saveGame();
    }

    addMoney(amount) {
        this.playerData.money += amount;
        this.addExperience(amount * 0.1); // Опыт за заработок
        this.updateCapitalHistory();
        this.notifyMoneyChanged();
        this.saveGame();
    }

    removeMoney(amount) {
        if (this.playerData.money >= amount) {
            this.playerData.money -= amount;
            this.updateCapitalHistory();
            this.notifyMoneyChanged();
            this.saveGame();
            return true;
        } else {
            console.warn(`Недостаточно денег! Текущий баланс: ${this.formatMoney(this.playerData.money)}, требуется: ${this.formatMoney(amount)}`);
            return false;
        }
    }

    getMoney() {
        return this.playerData.money;
    }

    addExperience(exp) {
        this.playerData.experience += exp;
        this.checkLevelUp();
        this.saveGame();
    }

    checkLevelUp() {
        const levelUpThreshold = this.playerData.level * 1000;
        if (this.playerData.experience >= levelUpThreshold) {
            this.playerData.level++;
            this.playerData.experience -= levelUpThreshold;
            console.log(`Поздравляем! Вы достигли ${this.playerData.level} уровня!`);
            this.unlockAchievement(`Достигнут уровень ${this.playerData.level}`);
        }
    }

    unlockAchievement(achievementName) {
        if (!this.playerData.achievements.includes(achievementName)) {
            this.playerData.achievements.push(achievementName);
            console.log(`Достижение разблокировано: ${achievementName}`);
            // Бонус за достижение
            this.addMoney(1000 * this.playerData.level);
            this.showNotification(`Достижение: ${achievementName}! Награда: ${this.formatMoney(1000 * this.playerData.level)} руб.`);
        }
    }

    showNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'event-notification';
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    calculateMonthlyIncome() {
        let totalIncome = 0;

        // Доход от недвижимости
        this.playerData.ownedProperties.forEach(property => {
            totalIncome += property.price * (property.dailyIncomePercent / 100) * 30;
            // Вычитаем расходы на содержание
            totalIncome -= property.maintenanceCost;
        });

        // Доход от акций (дивиденды)
        this.playerData.ownedStocks.forEach(stock => {
            totalIncome += stock.currentPrice * (stock.dividendRate / 100);
        });

        // Банковские проценты
        this.playerData.bankProducts.forEach(product => {
            if (product.isOwned) {
                totalIncome += product.amount * (product.interestRate / 100);
            }
        });

        this.playerData.monthlyIncome = Math.max(totalIncome, 0); // Не допускаем отрицательных доходов
        return this.playerData.monthlyIncome;
    }

    updateCapitalHistory() {
        this.playerData.capitalHistory.push({
            date: new Date(),
            capital: this.playerData.money + this.calculateMonthlyIncome()
        });
        // Ограничиваем историю последними 30 записями
        if (this.playerData.capitalHistory.length > 30) {
            this.playerData.capitalHistory.shift();
        }
    }

    startIncomeTimer() {
        setInterval(() => {
            const income = this.calculateMonthlyIncome();
            if (income > 0) {
                this.addMoney(income);
                console.log(`Получен ежемесячный доход: ${this.formatMoney(income)} руб.`);
            }
            this.applyDepreciation();
        }, 30000); // Каждые 30 секунд = 1 месяц в игре
    }

    applyDepreciation() {
        // Обесценивание предметов роскоши
        this.playerData.luxuryItems.forEach(item => {
            if (item.isOwned) {
                const depreciation = item.price * item.depreciationRate / 12; // Ежемесячное обесценивание
                item.price -= depreciation;
                if (item.price < 0) item.price = 0;
            }
        });
    }

    startMarketSimulation() {
        setInterval(() => {
            // Симуляция изменения цен на акции
            this.playerData.stocks.forEach(stock => {
                const volatility = stock.volatility;
                const change = (Math.random() * 2 - 1) * volatility * 100; // Случайное изменение
                stock.currentPrice += change;
                stock.currentPrice = Math.max(stock.currentPrice, 1); // Цена не может быть отрицательной
            });
            this.saveGame();
        }, 60000);

    startRandomEvents() {
        setInterval(() => {
            if (Math.random() < 0.3) { // 30% шанс события каждый час игры
                this.triggerRandomEvent();
            }
        }, 60000); // Каждые 60 секунд = 1 час в игре
    }

    triggerRandomEvent() {
        const events = [
            {
                name: "Экономический кризис",
                description: "Фондовый рынок упал на 20%. Цены на акции снизились.",
                effect: () => {
                    this.playerData.stocks.forEach(stock => {
                        stock.currentPrice *= 0.8;
                    });
                }
            },
            {
                name: "Финансовый успех",
                description: "Вы получили неожиданный доход в 5 000 руб.!",
                effect: () => this.addMoney(5000)
            },
            {
                name: "Ремонт недвижимости",
                description: "Требуется срочный ремонт. Расходы: 10 000 руб.",
                effect: () => this.removeMoney(10000)
            },
            {
                name: "Рост дивидендов",
                description: "Дивиденды по акциям увеличились на 2 %!",
                effect: () => {
                    this.playerData.stocks.forEach(stock => {
                        stock.dividendRate += 2;
                    });
                }
            }
        ];

        const randomEvent = events[Math.floor(Math.random() * events.length)];
        this.playerData.events.push({
            name: randomEvent.name,
            description: randomEvent.description,
            timestamp: new Date()
        });

        randomEvent.effect();
        this.showNotification(`${randomEvent.name}: ${randomEvent.description}`);
        this.saveGame();
    }

    notifyMoneyChanged() {
        const event = new CustomEvent('moneyChanged', {
            detail: { money: this.playerData.money }
        });
        document.dispatchEvent(event);
    }

    subscribeToEvents() {
        document.addEventListener('moneyChanged', () => {
            UIManager.updateMoneyDisplay();
            UIManager.updateIncomeDisplay();
            UIManager.updateLevelDisplay();
        });
    }

    // Инициализация систем
    initializeStockMarket() {
        return [
            {
                companyName: "Газпром",
                currentPrice: 150,
                dividendRate: 12,
                marketCap: 5000000000,
                volatility: 0.05
            },
            {
                companyName: "Сбербанк",
                currentPrice: 250,
                dividendRate: 8,
                marketCap: 4000000000,
                volatility: 0.03
            },
            {
                companyName: "Яндекс",
                currentPrice: 4500,
                dividendRate: 5,
                marketCap: 2000000000,
                volatility: 0.1
            }
        ];
    }

    initializeRealEstate() {
        return [
            {
                propertyName: "Офисное помещение (20 м²)",
                price: 300000,
                dailyIncomePercent: 2,
                maintenanceCost: 5000
            },
            {
                propertyName: "Торговая точка в ТЦ",
                price: 800000,
                dailyIncomePercent: 3,
                maintenanceCost: 15000
            },
            {
                propertyName: "Квартира для сдачи",
                price: 5000000,
                dailyIncomePercent: 1.5,
                maintenanceCost: 8000
            }
        ];
    }

    initializeLuxuryItems() {
        return [
            {
                itemName: "Lada Granta",
                price: 800000,
                category: "Автомобиль",
                depreciationRate: 0.2
            },
            {
                itemName: "BMW 5 Series",
                price: 5000000,
                category: "Автомобиль",
                depreciationRate: 0.15
            },
            {
                itemName: "iPhone 15 Pro",
                price: 150000,
                category: "Гаджет",
                depreciationRate: 0.3
            }
        ];
    }

    initializeBankProducts() {
        return [
            {
                productName: "Срочный вклад на 3 месяца",
                interestRate: 5,
                termMonths: 3,
                isOwned: false,
                amount: 0
            },
            {
                productName: "Срочный вклад на 1 год",
                interestRate: 8,
                termMonths: 12,
                isOwned: false,
                amount: 0
            },
            {
                productName: "Накопительный счёт",
                interestRate: 3,
                termMonths: 0,
                isOwned: false,
                amount: 0
            }
        ];
    }

    formatMoney(amount) {
        return new Intl.NumberFormat('ru-RU').format(amount);
    }
}

class UIManager {
    constructor(gameManager) {
        this.gameManager = gameManager;
        this.initElements();
        this.setupEventListeners();
        this.updateAllDisplays();
        this.renderSystems();
        this.setupTabs();
    }

    initElements() {
        this.moneyCounter = document.getElementById('money-counter');
        this.incomeCounter = document.getElementById('monthly-income');
        this.levelCounter = document.getElementById('level');
        this.experienceCounter = document.getElementById('experience');
        this.nextLevelCounter = document.getElementById('next-level');
        this.workBtn = document.getElementById('work-btn');
        this.investBtn = document.getElementById('invest-btn');
        this.stocksList = document.getElementById('stocks-list');
        this.propertiesList = document.getElementById('properties-list');
        this.luxuryItemsList = document.getElementById('luxury-items-list');
        this.bankProductsList = document.getElementById('bank-products-list');
        this.achievementsList = document.getElementById('achievements-list');
        this.eventsList = document.getElementById('events-list');
        this.tabBtns = document.querySelectorAll('.tab-btn');
        this.tabContents = document.querySelectorAll('.tab-content');
    }

    setupEventListeners() {
        this.workBtn.addEventListener('click', () => {
            this.gameManager.addMoney(100);
            console.log('Вы заработали 100 руб. работой');
        });

        this.investBtn.addEventListener('click', () => {
            alert('Функция инвестирования в разработке!');
        });

        // Переключение вкладок
        this.tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.getAttribute('data-tab');
                this.switchTab(tabName);
            });
        });
    }

    switchTab(tabName) {
        // Убираем активный класс у всех кнопок и вкладок
        this.tabBtns.forEach(btn => btn.classList.remove('active'));
        this.tabContents.forEach(content => content.classList.remove('active'));

        // Добавляем активный класс нужной кнопке и вкладке
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // При переключении на вкладку событий — обновляем их отображение
        if (tabName === 'events') {
            this.renderEvents();
        }
    }

    updateMoneyDisplay() {
        if (this.moneyCounter) {
            this.moneyCounter.textContent = this.gameManager.formatMoney(this.gameManager.getMoney());
        }
    }

    updateIncomeDisplay() {
        if (this.incomeCounter) {
            const income = this.gameManager.calculateMonthlyIncome();
            this.incomeCounter.textContent = this.gameManager.formatMoney(income);
        }
    }

    updateLevelDisplay() {
        if (this.levelCounter) {        this.levelCounter.textContent = this.gameManager.playerData.level;
    }

    updateExperienceDisplay() {
        if (this.experienceCounter && this.nextLevelCounter) {
            const currentExp = this.gameManager.playerData.experience;
            const nextLevelExp = this.gameManager.playerData.level * 1000;
            this.experienceCounter.textContent = currentExp;
            this.nextLevelCounter.textContent = nextLevelExp;

            // Обновляем прогресс-бар опыта
            const progress = (currentExp / nextLevelExp) * 100;
            const progressElement = document.querySelector('.progress');
            if (progressElement) {
                progressElement.style.width = `${Math.min(progress, 100)}%`;
            }
        }
    }

    updateAllDisplays() {
        this.updateMoneyDisplay();
        this.updateIncomeDisplay();
        this.updateLevelDisplay();
        this.updateExperienceDisplay();
    }

    renderSystems() {
        this.renderStocks();
        this.renderProperties();
        this.renderLuxuryItems();
        this.renderBankProducts();
        this.renderAchievements();
        this.renderEvents();
    }

    renderStocks() {
        this.stocksList.innerHTML = '';
        this.gameManager.playerData.stocks.forEach((stock, index) => {
            const stockElement = document.createElement('div');
            stockElement.className = 'item';
            stockElement.innerHTML = `
                <h3>${stock.companyName}</h3>
                <p>Цена: ${this.gameManager.formatMoney(stock.currentPrice)} руб.</p>
                <p>Дивиденды: ${stock.dividendRate}%</p>
                <p>Капитализация: ${this.gameManager.formatMoney(stock.marketCap)} руб.</p>
                <button class="buy-btn" data-type="stock" data-index="${index}">Купить</button>
            `;
            this.stocksList.appendChild(stockElement);
        });

        // Обработчики для кнопок покупки акций
        document.querySelectorAll('[data-type="stock"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.getAttribute('data-index'));
                this.buyStock(index);
            });
        });
    }

    buyStock(index) {
        const stock = this.gameManager.playerData.stocks[index];
        if (this.gameManager.removeMoney(stock.currentPrice)) {
            // Добавляем акцию в список купленных
            this.gameManager.playerData.ownedStocks.push({...stock, purchasePrice: stock.currentPrice});
            console.log(`Куплена акция: ${stock.companyName} за ${this.gameManager.formatMoney(stock.currentPrice)} руб.`);
            this.gameManager.saveGame();
            this.renderStocks(); // Обновляем отображение
        }
    }

    renderProperties() {
        this.propertiesList.innerHTML = '';
        this.gameManager.playerData.properties.forEach((property, index) => {
            const propertyElement = document.createElement('div');
            propertyElement.className = 'item';
            propertyElement.innerHTML = `
                <h3>${property.propertyName}</h3>
                <p>Цена: ${this.gameManager.formatMoney(property.price)} руб.</p>
                <p>Доход: ${property.dailyIncomePercent}% в день</p>
                <p>Расходы: ${this.gameManager.formatMoney(property.maintenanceCost)} руб./мес</p>
                <button class="buy-btn" data-type="property" data-index="${index}">Купить</button>
            `;
            this.propertiesList.appendChild(propertyElement);
        });

        // Обработчики для кнопок покупки недвижимости
        document.querySelectorAll('[data-type="property"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.getAttribute('data-index'));
                this.buyProperty(index);
            });
        });
    }

    buyProperty(index) {
        const property = this.gameManager.playerData.properties[index];
        if (this.gameManager.removeMoney(property.price)) {
            // Добавляем недвижимость в список купленных
            this.gameManager.playerData.ownedProperties.push(property);
            console.log(`Куплено имущество: ${property.propertyName} за ${this.gameManager.formatMoney(property.price)} руб.`);
            this.gameManager.saveGame();
            this.renderProperties(); // Обновляем отображение
        }
    }

    renderLuxuryItems() {
        this.luxuryItemsList.innerHTML = '';
        this.gameManager.playerData.luxuryItems.forEach((item, index) => {
            const itemElement = document.createElement('div');
            itemElement.className = 'item';
            itemElement.innerHTML = `
                <h3>${item.itemName}</h3>
                <p>Цена: ${this.gameManager.formatMoney(item.price)} руб.</p>
                <p>Категория: ${item.category}</p>
                <p>Обесценивание: ${item.depreciationRate * 100}% в год</p>
                <button class="buy-btn" data-type="luxury" data-index="${index}">Купить</button>
            `;
            this.luxuryItemsList.appendChild(itemElement);
        });
    }

    renderBankProducts() {
        this.bankProductsList.innerHTML = '';
        this.gameManager.playerData.bankProducts.forEach((product, index) => {
            const productElement = document.createElement('div');
            productElement.className = 'item';
            productElement.innerHTML = `
                <h3>${product.productName}</h3>
                <p>Процентная ставка: ${product.interestRate}%</p>
                <p>Срок: ${product.termMonths || 'бессрочный'} месяцев</p>
                ${product.isOwned ?
                    `<p class="income-indicator">Вложено: ${this.gameManager.formatMoney(product.amount)} руб.</p>` :
            `<button class="buy-btn" data-type="bank" data-index="${index}">Открыть вклад</button>`
            }`;
            this.bankProductsList.appendChild(productElement);
        });
    }

    renderAchievements() {
        this.achievementsList.innerHTML = '';
        const achievements = this.gameManager.playerData.achievements;

        if (achievements.length === 0) {
            this.achievementsList.innerHTML = '<p>Пока нет достижений. Достигайте целей, чтобы разблокировать их!</p>';
            return;
        }

        achievements.forEach(achievement => {
            const achievementElement = document.createElement('div');
            achievementElement.className = 'item achievement';
            achievementElement.innerHTML = `
                <h3>${achievement}</h3>
                <p>Награда: +${this.gameManager.formatMoney(1000 * this.gameManager.playerData.level)} руб.</p>
            `;
            this.achievementsList.appendChild(achievementElement);
        });
    }

    renderEvents() {
        this.eventsList.innerHTML = '';
        const events = this.gameManager.playerData.events;

        if (events.length === 0) {
            this.eventsList.innerHTML = '<p>Пока нет событий. Следите за обновлениями!</p>';
            return;
        }

        events.slice(-10).reverse().forEach(event => { // Последние 10 событий
            const eventElement = document.createElement('div');
            eventElement.className = 'item event';
            eventElement.innerHTML = `
                <h3>${event.name}</h3>
                <p>${event.description}</p>
                <small>${new Date(event.timestamp).toLocaleString('ru-RU')}</small>
            `;
            this.eventsList.appendChild(eventElement);
        });
    }
}

// Инициализация игры при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.gameManager = new GameManager();
    window.uiManager = new UIManager(window.gameManager);

    // Периодическое обновление данных (каждую секунду)
    setInterval(() => {
        window.uiManager.updateAllDisplays
    }, 1000);

    // Периодическое сохранение игры (каждые 5 минут реального времени)
    setInterval(() => {
        window.gameManager.saveGame();
        console.log('Автосохранение игры');
    }, 300000);

    console.log('Игра инициализирована:', window.gameManager.playerData);
});

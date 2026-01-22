document.addEventListener('DOMContentLoaded', function() { // загрузка html
    function get(id) { return document.getElementById(id); } // Функция-помощник для поиска элементов

    var savedUser = localStorage.getItem('userName'); // имя юз из памяти 
    var isBookingPage = window.location.pathname.includes('booking.html'); // проверка страницы

    //ОТЧЕТ В КОНСОЛЬ
    console.group("ОТЧЕТ СИСТЕМЫ"); 
    console.log("Текущий сеанс:", savedUser || "Гость"); // кто сейчас в системе
    var allOrders = JSON.parse(localStorage.getItem('myBookings') || '[]'); // все заказы
    console.log("Все заказы в глобальной базе устройства:", allOrders); 
    console.groupEnd(); ё  

    //FETCH API СИНХРОНИЗАЦИЯ 
    async function sync(data, action) { 
        console.log(" [FETCH] " + action + ":", data); 
        try {
            await fetch('https://jsonplaceholder.typicode.com/posts', { 
                method: 'POST', 
                body: JSON.stringify(data), 
                headers: { 'Content-type': 'application/json; charset=UTF-8' } 
            });
            console.log("✅ Синхронизация успешна");
        } catch (e) { 
            console.log("⚠️ Offline mode: данные сохранены локально"); 
        } 
    }
    

    //БРОНЬ ТОЛЬКО ДЛЯ АВТОРИЗОВАННЫХ)
    if (isBookingPage && !savedUser) { // ЕСЛИ НЕТ ВХОДА
        alert("Пожалуйста, войдите в систему!"); 
        window.location.href = 'registration.html'; 
        return; 
    }

    var tourButtons = document.querySelectorAll('.tour-card .btn-book'); // Ищем все кнопки "Забронировать"
    for (var i = 0; i < tourButtons.length; i++) {
        tourButtons[i].onclick = function(e) { // При клике на кнопку тура
            e.preventDefault(); 
            if (!savedUser) { // Если не вошел 
                alert('Сначала авторизуйтесь!'); 
                window.location.href = 'registration.html'; 
            } else { // Если вошел
                var card = e.target.closest('.tour-card'); // Находим карточку этого тура
                var tourName = card.querySelector('h2').innerText; // Берем название тура
                window.location.href = 'booking.html?tour=' + encodeURIComponent(tourName); // Идем на бронь с названием в URL
            }
        };
    }

    //ВХОД / РЕГИСТРАЦИЯ
    var toggleLink = document.querySelector('.login-link'); //  "Войти в систему"
    var isLoginMode = false; // По умолчанию режим регистрации

    if (toggleLink) { // Если ссылка найдена
        toggleLink.onclick = function(e) { // При клике "Войти / Регистрация"
            e.preventDefault(); 
            isLoginMode = !isLoginMode; 
            document.querySelector('.gold-title').innerText = isLoginMode ? 'Вход' : 'Регистрация'; 
            document.querySelector('.btn-gold-action').innerText = isLoginMode ? 'Войти' : 'Создать аккаунт';  
            toggleLink.innerText = isLoginMode ? 'Создать аккаунт' : 'Войти в систему';

            var extraFields = [get('regPhone'), get('regAge')]; // Поля, которые не нужны при входе
            extraFields.forEach(function(el) { // Для каждого лишнего поля
                if (el) el.parentElement.style.display = isLoginMode ? 'none' : 'block'; // Скрываем или показываем его
            });
        };
    }

    window.handleRegister = function() { // Функция, привязанная к кнопке в HTML
        var name = get('regName').value.trim(); //имя 
        var pass = get('regPass').value.trim(); //пароль
        if (name && pass) { // Если поля заполнены
            localStorage.setItem('userName', name); // Запоминаем имя в браузере
            sync({user: name, type: isLoginMode ? 'login' : 'reg'}, "AUTH"); // Отправляем отчет на сервер
            alert(isLoginMode ? "С возвращением, " + name : "Вы зарегистрированы!"); 
            window.location.href = 'index.html'; 
        } else {
            alert("Заполните поля!"); 
        }
    };

    //БРОНИРОВАНИЕ (С ПРИВЯЗКОЙ К ИМЕНИ)
    var orderForm = get('orderForm'); // Ищем форму брони
    if (orderForm && isBookingPage) { // Если мы на странице бронирования
        var tourTitle = new URLSearchParams(window.location.search).get('tour') || "Экскурсия"; // Берем имя тура из URL
        if (get('displayTourName')) get('displayTourName').innerText = tourTitle; // имя тура в заголовок

        orderForm.onsubmit = function(e) { // При нажатии "Подтвердить"
            e.preventDefault(); 
            var bookings = JSON.parse(localStorage.getItem('myBookings') || '[]'); //список всех броней
            var order = { // Создаем новый заказ
                id: Date.now(), // Уникальный ID по времени
                user: savedUser,
                tour: tourTitle,
                date: get('date').value, 
                time: get('time').value 
            };
            
            if(!order.date) { alert("Выберите дату!"); return; } // Проверка заполнения даты

            bookings.push(order); // Добавляем новый заказ в массив
            localStorage.setItem('myBookings', JSON.stringify(bookings)); // Сохраняем обновленный массив в память
            sync(order, "NEW_ORDER"); // Отправляем заказ на сервер

            alert("Тур забронирован!"); 
            window.location.href = 'index.html'; 
        };
    }

    //СКРОЛЛ-БЛОК (ФИЛЬТРАЦИЯ ПОЛЬЗОВАТЕЛЯ) ===

    var statusBox = get('bookingStatus'); // место для вывода броней на главной
    var allBookings = JSON.parse(localStorage.getItem('myBookings') || '[]'); 
    
    var userBookings = allBookings.filter(function(item) { // Фильтруем заказы
        return item.user === savedUser; // Оставляем только те, что сделал текущий юзер WOW
    });

    if (statusBox && savedUser && userBookings.length > 0) { // Если юзер вошел и у него есть заказы
        statusBox.innerHTML = '<div id="scrollContainer" style="display:flex; overflow-x:auto; gap:15px; padding-bottom:15px;"></div>'; // Создаем контейнер-скролл
        var list = get('scrollContainer'); // Берем этот контейнер

        for (var j = 0; j < userBookings.length; j++) { // Циклом создаем карточки заказов
            var item = userBookings[j]; // Берем один заказ
            var el = document.createElement('div'); 
            el.className = 'booking-info-bar multi';
            el.style.minWidth = "280px"; //ширина для листания
            el.innerHTML = //данные карточки
                '<div class="info-content">' +
                    '<strong>' + item.tour + '</strong><br>' +
                    '<span>' + item.date + ' в ' + item.time + '</span>' +
                '</div>' +
                '<button class="cancel-btn" data-id="' + item.id + '" style="background:none; border:none; color:red; font-size:26px; cursor:pointer;">&times;</button>'; // Кнопка-крестик
            list.appendChild(el); // Добавляем карточку в список
        }

        statusBox.onclick = function(e) { //событие клика
            if (e.target.classList.contains('cancel-btn')) { // Если кликнули по крестику
                var idToRemove = Number(e.target.getAttribute('data-id')); // Берем ID заказа
                if(confirm("Удалить этот заказ?")) { 
                    var globalBookings = JSON.parse(localStorage.getItem('myBookings') || '[]'); // Грузим всю базу
                    var filtered = globalBookings.filter(function(b) { return b.id !== idToRemove; }); // Удаляем заказ по ID
                    localStorage.setItem('myBookings', JSON.stringify(filtered)); // Сохраняем чистую базу
                    sync({deletedId: idToRemove}, "DELETE"); // Сообщаем серверу об удалении
                    window.location.reload(); 
                }
            }
        };
    }

    //ВЫХОД И ИНТЕРАКТИВ
    var authBtn = document.querySelector('.come_in button'); // Кнопка пользователя в шапке
    if (authBtn && savedUser) { // Если юзер авторизован
        authBtn.innerHTML = '<i class="fa-solid fa-user" style="color: #FFD700; margin-right: 8px;"></i>' + savedUser; 
        authBtn.onclick = function() { // При клике на имя
            if(confirm("Выйти? История ваших заказов сохранится.")) { // Спрашиваем выход
                localStorage.removeItem('userName'); 
                window.location.href = 'index.html'; 
            } 
        };
    }
    var inputs = document.querySelectorAll('input'); 
    for (var n = 0; n < inputs.length; n++) { // Циклом вешаем события
        inputs[n].oninput = function(e) { e.target.style.borderColor = "#FFD700"; }; // Золотая рамка при наборе текста
        inputs[n].onblur = function(e) { e.target.style.borderColor = ""; }; // Сброс цвета при потере фокуса
    }
});

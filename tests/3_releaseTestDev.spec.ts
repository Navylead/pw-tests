// @ts-check
import {test, expect} from "@playwright/test"
import {LoginPage} from "../pages/LoginPage"
import {Editor} from "../pages/Editor"
import {Dashboard} from "../pages/Dashboard"
import { MainPage } from "../pages/MainPage"
import { AiWorkshop } from "../pages/AiWorkshop"
import auth1 from "../auth/auth1.json"
import creds from "../auth/creds.json"
import RegistrationPage from "../pages/RegistrationPage"
import type { Response } from '@playwright/test'


test.describe('Релизные тесты', ()=>{

test.describe('Registration', ()=>{
  test.beforeEach(async({page})=>{
    page.setViewportSize({"width": 1600, "height": 900})
  })

  test('Регистрация по паролю с моком', async({page})=>{
    const register = new RegistrationPage(page)
    await page.route('**/api/auth/register', async route =>{
      await route.fulfill({
        status: 201,
        body: JSON.stringify({
          message: "Ваш аккаунт был создан."
      })
      })
    })    
    const mockName: string = 'mock_user'
    const mockEmail: string = 'testmock@gmail.com'
    const password: string = '0123456789'
    // Регистрация
    await register.registerTest(mockName, mockEmail, password)
    // Отображение попапа успешной регистрации
    const registrationDonePopap = page.locator('.auth-form__wrapper')
    const registrationDoneBtn = registrationDonePopap.locator('button:has-text("Хорошо")')
    await registrationDonePopap.waitFor() // Попап
    await registrationDoneBtn.waitFor()   // Кнопка    

    await page.pause()
  })

  test.skip('Регистрация по коду с моком', async ({page})=>{
    const register = new RegistrationPage(page)
    const dashboard = new Dashboard(page)
    // Мокируем ответ АПИ регистрации
    await page.route('**/api/register/code', async route => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          message: "Ваш аккаунт был создан." 
        })
      })
    })
    // Мокируем ответ АПИ верификации
    await page.route('**/api/verify/code', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: auth1.origins[0].localStorage[11].value.slice(7),
          token_type: "Bearer"
        })
      })
    })
    // Регистрация по коду
    let mockEmail: string = 'string128128@mail.ru', mockName: string = 'ПО КОДУ'
    await page.goto('https://flyvi.dev/app/login')
    await page.locator('text=Зарегистрируйтесь').click()
    await page.locator('[placeholder="Введите полное имя"]').fill(mockName)
    await page.locator('[placeholder="Введите адрес электронной почты"]').fill(mockEmail)
    const [registerResponse] = await Promise.all([
      page.waitForResponse('**/api/register/code'),
      register.registrationByCodeBtn.click()          
    ])
    // const registerMessage = await response.json()
    // console.log(registerMessage);
    const codeInputs = page.locator('.dialog_code')
    await expect(codeInputs).toBeVisible()
    for(let i = 0; i < 4; i++) {
      await codeInputs.locator('input').nth(i).fill('9')
    }
    await register.checkBoxTermOfUse.click()
    const [verifyResponse] = await Promise.all([
      page.waitForResponse('**/api/verify/code'),
      register.registrationBtn.click()
    ])
    // const verifyMessage = await verifyResponse.json()
    // console.log(verifyMessage);
    await dashboard.createDesignBtn.waitFor()

    await page.pause()
  })

  test('Регистрация пользователя', async({page})=>{
    const register = new RegistrationPage(page)
    const randomNumber = Math.floor(Math.random() * 100)
    const name: string = 'testdelete'
    const email: string = `testdelete${randomNumber}@gmail.com`
    const password: string = '8888888888'     
    // Регистрация
    const [request] = await Promise.all([
        page.waitForRequest('https://api.flyvi.dev/api/auth/register', {timeout:25000}),
        register.registerTest(name, email, password)
    ])
    // Проверка запроса
    const reqBody = await JSON.parse(request.postData() ?? '{}')
    expect(reqBody.email).toEqual(email)        // Проверка почты в запросе
    expect(reqBody.password).toEqual(password)  // Проверка пароля в запросе
    expect(reqBody.subscribed).toBe(true)       // Проверка чекбокса подписки на рассылку в запросе
    // Проверка ответа
    const respPromise = page.waitForResponse('https://api.flyvi.dev/api/auth/register')
    const resp = await respPromise					
    const respBody = await resp.json()
    expect(respBody.message).toEqual("Ваш аккаунт был создан.")
    await page.locator('[class="dialog-wrapper dialog-wrapper__success"] h2 >> text=Ещё немного!').isVisible()
    await page.locator('[class="dialog-wrapper dialog-wrapper__success"] button >> text=Хорошо').isVisible()

    await page.pause()
  })

  test('Регистрация использующимся EMAIL', async ({page})=>{
    const register = new RegistrationPage(page)
    const name: string = 'testdelete'
    const email: string = creds.emailTestFree
    const password: string = '8888888888'  
    // Регистрация
    await register.registerTest(name, email, password)
    const response = await page.waitForResponse('**/api/auth/register')
    const jsonResponse = await response.json()
    expect(jsonResponse.errors.email[0]).toEqual('Данный email уже зарегистрирован')
    const errorMessage = page.getByText('Данный email уже зарегистрирован')
    await errorMessage.waitFor()

    await page.pause()
  })

  test('Регистрация через временный EMAIL', async ({page})=>{
    const register = new RegistrationPage(page)
    const name: string = 'testdelete'
    const email: string = creds.email1
    const password: string = '8888888888'  
    // Регистрация
    await register.registerTest(name, email, password)
    const response = await page.waitForResponse('**/api/auth/register')
    const jsonResponse = await response.json()
    expect(jsonResponse.errors.email[0]).toEqual('Регистрация с данного email невозможна. Попробуйте другой email')
    const errorMessage = page.getByText('Регистрация с данного email невозможна. Попробуйте другой email')
    await errorMessage.waitFor()

    await page.pause()
  })
})

test.describe('Sign in', ()=>{

  test.beforeEach(async({page})=>{
    page.setViewportSize({"width": 1600, "height": 900})
  })

  test('АВТОРИЗАЦИЯ. Корректные креды', async({page})=>{
    const loginPage = new LoginPage(page)
    const dashboard = new Dashboard(page)
    // Авторизация
    await loginPage.loginTest(creds.emailTest, creds.passwordTest)   
    // Проверка ответов АПИ для "login" "me"
    expect(loginPage.loginResponse.access_token).not.toEqual('')
    // fs.writeFileSync('token.json', token.access_token)        <<Запись токена в файл>>  
    expect(loginPage.meResponse.user.id).toEqual(271)
    expect(loginPage.meResponse.user.name).toEqual("KIRILL")
    expect(loginPage.meResponse.user.email).toEqual(creds.emailTest)
    expect(loginPage.meResponse.user.tariff.name).toEqual('Pro (Архив)')
    // Ожидание успешного перехода на главную страницу
    await page.waitForURL('https://flyvi.dev/app')
    // Проверка, что авторизация была успешной (например, отображение кнопки СОЗДАТЬ ДИЗАЙН)
    await dashboard.createDesignBtn.waitFor()

    await page.pause()
})

test("АВТОРИЗАЦИЯ. Проверка скидки на первую генерацию", async ({page})=>{
    const loginPage = new LoginPage(page)
    // Вход в ЛК и перехват АПИ
    const [meAPI] = await Promise.all([
        page.waitForResponse('https://api.flyvi.dev/api/auth/me', {timeout:25000}),
        loginPage.loginTest(creds.testFirstGenerationEmail, creds.testFirstGenerationPassword)
    ])
    // Проверка, что есть поля со скидкой на первую генерацию
    const me = await meAPI.json() 
    expect(me.user.firstGenerationDiscount).toBe(true)
  })

test.skip('Восстановить пароль', async ({page})=>{
  const loginPage = new LoginPage(page)
  const dashboard = new Dashboard(page)
  const email: string = creds.emailTest
  await page.goto('https://flyvi.dev/app/login')
  // Восстанавливаем пароль
  await loginPage.restoreBtn.click()
  // Вводим свою почту
  await page.locator('.auth-form__main input[id="email"]').click()
  await page.locator('.auth-form__main input[id="email"]').fill(email)
  // Отправляем запрос
  const [resp] = await Promise.all([
    page.waitForResponse('**/api/password/forgot', {timeout: 25000}),
    page.locator('.auth-form__main button >> text=Восстановить пароль').click()
  ])
  // Проверяем, что отображается уведомление об отправке письма  
  const message = await resp.json()
  expect(message.message).toEqual('На email выслано письмо для сброса пароля.')

  await page.pause()
})

test('АВТОРИЗАЦИЯ. Пустые поля', async ({page})=>{
  const loginPage = new LoginPage(page)
  await page.goto('https://flyvi.dev/app/login')
  await loginPage.loginByPasswordBtn.waitFor()
  await loginPage.loginByPasswordBtn.click()
  await loginPage.submitBtn.click()
  const message1 = page.locator('.v-messages__message').nth(0)
  await expect(message1).toHaveText('E-mail не может быть пустым')
  await expect(message1).toBeVisible()
  const message2 = page.locator('.v-messages__message').nth(1)
  // await expect(message2).toBeVisible()
  await page.pause()
})

test('АВТОРИЗАЦИЯ. Неверные креды', async ({page})=>{
  const loginPage = new LoginPage(page)
  const wrongCreds = ['lolololo@laluxy.com', '9876543210']
  await page.goto('https://flyvi.dev/app/login')
  await loginPage.loginByPasswordBtn.waitFor()
  await loginPage.loginByPasswordBtn.click()
  await loginPage.emailInput.fill(wrongCreds[0])
  await loginPage.passwordInput.fill(wrongCreds[1])
  await loginPage.submitBtn.click()
  const errorMessage = page.locator('.error-messages')
  await expect(errorMessage).toHaveText('Email или пароль введены некорректно.')
  await expect(errorMessage).toBeVisible()

  await page.pause()
})
})

test.describe('Тесты предпросмотра по ссылке', ()=>{
    test.beforeEach(async({page})=>{
        page.setViewportSize({"width": 1600, "height": 900})
    })
    test("Предпросмотр по ссылке. Режим предпросмотра по ссылке с открытым доступом", async({page})=>{
        // Ссылка с открытым доступом
        const [api] = await Promise.all([
            page.waitForResponse('https://api.flyvi.dev/api/designs/4d142cff-0f5f-45a5-9560-82582c1e27c3/view'),
            page.goto('https://flyvi.dev/app/designs/4d142cff-0f5f-45a5-9560-82582c1e27c3/view')
        ])
        // Проверяем, что активирован обычный режим
        const mode = await api.json()
        expect(mode.data.access_data.isMasterMode).toEqual(false)
        // Проверяем, что отображается текстовый декор
        await expect(page.locator('.flyvi-decor__text:has-text("Доступ по ссылке")'), "<<<ОШИБКА>>>").toBeVisible()

        await page.pause()
    })

    test("Предпросмотр по ссылке. Режим предпросмотра по ссылке в режиме Мастер-презы", async({page})=>{
        // Ссылка с открытым доступом с режимом Мастер-презы
        const [api] = await Promise.all([
            page.waitForResponse('https://api.flyvi.dev/api/designs/ea51d96d-ff18-4c12-a22f-de978c8a057a/view'),
            page.goto('https://flyvi.dev/app/designs/ea51d96d-ff18-4c12-a22f-de978c8a057a/view')
        ])
        // Проверяем, что активирован режим Мастер-презы
        const mode = await api.json()        
        expect(mode.data.access_data.isMasterMode).toEqual(true)        
        await expect(page.locator('.flyvi-story-decors.preview-page-51630'), "<<<ОШИБКА>>>").toBeVisible()

        await page.pause()
    })

    test("Предпросмотр по ссылке. Режим предпросмотра по ссылке без доступа", async({page})=>{
        // Ссылка с закрытым доступом к дизайну
        const [api] = await Promise.all([
            page.waitForResponse('https://api.flyvi.dev/api/designs/82f0143c-cf8d-44da-a8c4-639f8fe92c83/view'),
            page.goto('https://flyvi.dev/app/designs/82f0143c-cf8d-44da-a8c4-639f8fe92c83/view')
        ])
        // Проверяем, что доступа к дизайну по ссылке нет
        const mode = await api.json()
        expect(mode.data.access_data).toBeNull()
        // Проверяем, что отображается кнопка создания дизайна
        await page.getByRole('button', {name: "Создать дизайн"}).waitFor()

        await page.pause()
    })
    
    test("Гостевой доступ к дизайну. Просмотр", async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн и перехват АПИ
        const [api] = await Promise.all([
            page.waitForResponse('**/api/designs/4d142cff-0f5f-45a5-9560-82582c1e27c3*'),
            page.goto('https://flyvi.dev/app/designs/4d142cff-0f5f-45a5-9560-82582c1e27c3')
        ])
        // Проверка, что дизайн открыт только на просмотр
        const mode = await api.json()
        expect(mode.data.access_mode).toEqual('VIEW')
        // Проверка отображения декора
        await editor.decor.first().waitFor()
        await editor.decor.first().highlight()
        // Проверка, что не отображается кнопка сохранения изменений
        await expect(editor.changeDesignSizeBtn).not.toBeVisible()

        await page.pause()        
    })

    test("Гостевой доступ к дизайну. Редактирование", async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн и перехват АПИ
        const [api] = await Promise.all([
            page.waitForResponse('**/api/designs/ea51d96d-ff18-4c12-a22f-de978c8a057a*'),
            page.goto('https://flyvi.dev/app/designs/ea51d96d-ff18-4c12-a22f-de978c8a057a')
        ])
        // Проверка, что дизайн открыт на редактирование
        const mode = await api.json()
        expect(mode.data.access_mode).toEqual('EDIT')
        // Проверка отображения декора
        await editor.decor.first().waitFor()
        await editor.decor.first().highlight()
        // Проверка отображения кнопки "Изменить размер"
        await expect(editor.changeDesignSizeBtn).toBeVisible()
        await editor.changeDesignSizeBtn.highlight()

        await page.pause()   

    })

    test("Гостевой доступ к дизайну. Нет доступа", async({page})=>{
        // Переход в дизайн и перехват апи
        const [api] = await Promise.all([
            page.waitForResponse('**/api/designs/82f0143c-cf8d-44da-a8c4-639f8fe92c83*'),
            page.goto('https://flyvi.dev/app/designs/82f0143c-cf8d-44da-a8c4-639f8fe92c83')
        ])
        // Проверка, что прилетает 403-й код
        expect(api.status()).toEqual(403)
        // Проверка, что есть сообщение о закрытом доступе к дизайну
        const access = await api.json()
        expect(access.message).toEqual('Access denied to design')

        await page.pause()
    })
})

test.describe('Тесты премиумности', ()=>{
    test.beforeEach(async({page})=>{
        page.setViewportSize({"width": 1600, "height": 900})
    })

    test.use({ storageState: 'auth/authTestFree.json' });      // <<<ФАЙЛ С СОХРАНЁННОЙ СЕССИЕЙ ТАРИФА СТАРТ - mipipon*>>>

    test('Дашборд. Проверка тарифа в ЛК', async ({page})=>{
        const dashboard = new Dashboard(page)
        await page.goto('https://flyvi.dev/app')   
        // Переход в настройки ЛК
        await dashboard.userLogo.waitFor()
        await dashboard.userLogo.click()
        // Переход на вкладку Подписка
        await page.getByText('Настройки').click()
        await page.waitForURL('**/app/user/profile')
        await page.getByRole('link', {name: "Подписка"}).click()
        await page.waitForURL('**/app/user/subscribe')        
        // Проверяем, что отображается тариф Старт
        const tariff = page.locator('.user-tariff_text') 
        await tariff.waitFor({timeout: 10000})     
        const tariffName: string = await tariff.innerText()
        expect(tariffName).toContain('СТАРТ')

        await page.pause()
    })

    test('↓↓↓ ИИ-мастерская. Отображение попапа платной подписки при ГЕНЕРАЦИИ ФОТО на бесплатном тарифе', async ({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])        
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Аватарки
        await dashboard.userLogo.waitFor()
        // Вводим промпт и запускаем генерацию фото
        const textInput = page.locator('.textarea_bottom textarea')
        await textInput.fill('Рандомное изображение')
        await dashboard.imgGenerateBtn.click()
        // Проверяем, что появляется попап платной подписки
        const banner = page.locator('.dialog-box')
        await banner.waitFor()
        await banner.locator('button >> text=Получить бесплатную пробную версию').waitFor()   

        await page.pause()
    })

    test('↓↓↓ ИИ-мастерская. Отображение попапа платной подписки при использовании ии-мастерской на бесплатном тарифе', async ({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака
                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Аватарки
        await dashboard.userLogo.waitFor()
        await dashboard.aiImage.click()
        const colorizationBtn = page.locator('.dialog-wrapper >> text=Колоризация')
        await colorizationBtn.click()
        // Проверяем, что отображается баннер перехода на платную подписку
        await dashboard.proBanner.waitFor()
        await dashboard.proBanner.locator('button >> text=Получить бесплатную пробную версию').waitFor()
        
        await page.pause()
    })

    test('↓↓↓ ИИ-мастерская. СКАЧИВАНИЕ ии-фото на бесплатном тарифе. ИСТОРИЯ ГЕНЕРАЦИИ. СПИСОК', async ({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Аватарки
        await dashboard.userLogo.waitFor()
        // Клик по кнопке скачивания в попапе
        const aiImage = page.locator('[class="ai-generator__history"] [class="image-container"]').first()        
        await aiImage.hover()
        await aiImage.locator('button').nth(2).highlight()        
        await aiImage.locator('button').nth(2).click()
        // Проверяем, что отображается баннер перехода на платную подписку
        await dashboard.proBanner.waitFor()
        await dashboard.proBanner.locator('button >> text=Получить бесплатную пробную версию').waitFor()
        // Проверяем, что скачивание началось
        const popupCloseBtn = page.locator('.dialogWrapper_FVcGt.dialogWrapperTriggered_Ee4v1 [class="close-icon"]')
        const [fileDownload] = await Promise.all([
            page.waitForEvent('download'),
            popupCloseBtn.click()
        ])
        // Проверяем, что фото скачалось
        expect(fileDownload).toBeTruthy()
        // Проверяем, что разрешение файла корректное
        const filename = fileDownload.suggestedFilename()
        expect(filename).toContain('.jpg')
        
        await page.pause()
    })

    test('↓↓↓ ИИ-мастерская. СКАЧИВАНИЕ ии-фото на бесплатном тарифе. ИСТОРИЯ ГЕНЕРАЦИИ. ПОПАП', async ({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Аватарки
        await dashboard.userLogo.waitFor()
        // Кликаем по сгененрированному фото
        await dashboard.aiImage.click()
        // Клик по кнопке скачивания в попапе
        const popupDownloadBtn = page.locator('.dialog_btn-container button.dialog_btn-helper').nth(1)
        await popupDownloadBtn.click()
        // Проверяем, что отображается баннер перехода на платную подписку
        await dashboard.proBanner.waitFor()
        await dashboard.proBanner.locator('button >> text=Получить бесплатную пробную версию').waitFor()
        // Проверяем, что скачивание началось
        const popupCloseBtn = page.locator('.dialogWrapper_FVcGt.dialogWrapperTriggered_Ee4v1 [class="close-icon"]')
        const [fileDownload] = await Promise.all([
            page.waitForEvent('download'),
            popupCloseBtn.click()
        ])
        // Проверяем, что фото скачалось
        expect(fileDownload).toBeTruthy()
        // Проверяем, что разрешение файла корректное
        const filename = fileDownload.suggestedFilename()
        expect(filename).toContain('.jpg')
        
        await page.pause()
    })

    test('↓↓↓ ИИ-мастерская. СКАЧИВАНИЕ ии-фото на бесплатном тарифе. ИИ-РЕДАКТОР', async ({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])        
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака              
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Аватарки
        await dashboard.userLogo.waitFor()
        // Переходим в ИИ-РЕДАКТОР
        await dashboard.aiImage.hover()
        const changeBtn = page.getByRole('button', {name: "Изменить"})
        await changeBtn.click()
        // Клик по кнопке скачивания в ИИ-РЕДАКТОРЕ
        const aiEditorDownloadBtn = page.locator('[class="ai-editor__main_canvas_img"] button').nth(4)
        await aiEditorDownloadBtn.click()
        // Проверяем, что отображается баннер перехода на платную подписку
        await dashboard.proBanner.waitFor()
        await dashboard.proBanner.locator('button >> text=Получить бесплатную пробную версию').waitFor()
        // Проверяем, что скачивание началось
        const popupCloseBtn = page.locator('.dialogWrapper_FVcGt.dialogWrapperTriggered_Ee4v1 [class="close-icon"]')
        const [fileDownload] = await Promise.all([
            page.waitForEvent('download'),
            popupCloseBtn.click()
        ])
        // Проверяем, что фото скачалось
        expect(fileDownload).toBeTruthy()
        // Проверяем, что разрешение файла корректное
        const filename = fileDownload.suggestedFilename()
        expect(filename).toContain('.jpg')
        
        await page.pause()
    })

    test('↓↓↓ ИИ-мастерская. СКАЧИВАНИЕ ии-фото на бесплатном тарифе. ГАЛЕРЕЯ', async ({page})=>{
        const dashboard = new Dashboard(page)        
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/gallery')
        ])              
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Аватарки
        await dashboard.userLogo.waitFor()
        // Клик по кнопке скачивания первого фото в списке
        const imgPreview = page.locator('[class="v-responsive__content"]').first()
        await imgPreview.hover()
        const downloadBtn = imgPreview.getByRole('button').nth(2)
        await downloadBtn.click()        
        // Проверяем, что отображается баннер перехода на платную подписку
        await dashboard.proBanner.waitFor()
        await dashboard.proBanner.locator('button >> text=Получить бесплатную пробную версию').waitFor()
        // Проверяем, что скачивание началось
        const popupCloseBtn = page.locator('.dialogWrapper_FVcGt.dialogWrapperTriggered_Ee4v1 [class="close-icon"]')
        const [fileDownload] = await Promise.all([
            page.waitForEvent('download'),
            popupCloseBtn.click()
        ])
        // Проверяем, что фото скачалось
        expect(fileDownload).toBeTruthy()
        // Проверяем, что разрешение файла корректное
        const filename = fileDownload.suggestedFilename()
        expect(filename).toContain('.jpg')
        
        await page.pause()
    })

    test('↓↓↓ ИИ-мастерская. СКАЧИВАНИЕ ии-фото на бесплатном тарифе. ГАЛЕРЕЯ. ПОПАП', async ({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/gallery')
        ])            
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Аватарки
        await dashboard.userLogo.waitFor()
        // Кликаем по сгененрированному фото
        const imgPreview = page.locator('[class="v-responsive__content"]').first()
        await imgPreview.click()
        // Ждём появления карточки фото
        const popup = page.locator('[class="dialog-wrapper"]')
        await popup.waitFor()
        // Кликаем по кнопке Скачать
        await popup.getByRole('button').nth(3).click()
        // Проверяем, что отображается баннер перехода на платную подписку
        await dashboard.proBanner.waitFor()
        await dashboard.proBanner.locator('button >> text=Получить бесплатную пробную версию').waitFor()
        // Проверяем, что скачивание началось
        const popupCloseBtn = page.locator('.dialogWrapper_FVcGt.dialogWrapperTriggered_Ee4v1 [class="close-icon"]')
        const [fileDownload] = await Promise.all([
            page.waitForEvent('download'),
            popupCloseBtn.click()
        ])
        // Проверяем, что фото скачалось
        expect(fileDownload).toBeTruthy()
        // Проверяем, что разрешение файла корректное
        const filename = fileDownload.suggestedFilename()
        expect(filename).toContain('.jpg')
        
        await page.pause()
    })

    test('⊗⊗⊗ ИИ-мастерская. СОЗДАНИЕ ДИЗАЙНА из ии-фото на бесплатном тарифе. ИСТОРИЯ ГЕНЕРАЦИИ. СПИСОК', async ({page, context})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Логотипа аккаунта
        await dashboard.userLogo.waitFor()
        // Создаём дизайн
        const aiImage = page.locator('[class="ai-generator__history"] [class="image-container"]').first()        
        await aiImage.hover()
        await aiImage.locator('button').nth(1).highlight()        
        await aiImage.locator('button').nth(1).click()
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            page.getByText(/использовать в дизайне/i).click()
        ])
        // Проверяем, что дизайн создался
        await newTab.waitForLoadState('load', {timeout: 25000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor()    
        
        await page.pause()
    })

    test('⊗⊗⊗ ИИ-мастерская. СОЗДАНИЕ ДИЗАЙНА из ии-фото на бесплатном тарифе. ИСТОРИЯ ГЕНЕРАЦИИ. ПОПАП', async ({page, context})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Логотипа аккаунта
        await dashboard.userLogo.waitFor()
        // Кликаем по сгененрированному фото
        await dashboard.aiImage.click()
        // Создаём дизайн
        const createDesign = page.getByRole('button', {name: "Использовать в дизайне"})
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            await createDesign.click()
        ])
        // Проверка, что дизайн создался
        await newTab.waitForLoadState('load', {timeout: 30000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor()        
        
        await page.pause()
    })

    test('⊗⊗⊗ ИИ-мастерская. СОЗДАНИЕ ДИЗАЙНА из ии-фото на бесплатном тарифе. ИИ-РЕДАКТОР', async ({page, context})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Логотипа аккаунта
        await dashboard.userLogo.waitFor()
        // Переходим в ИИ-РЕДАКТОР
        await dashboard.aiImage.hover()
        const goToEditor = page.locator('[class="image-container"]').first().locator('button').nth(4)        
        await goToEditor.click()
        // Создаём дизайн
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            page.locator('[class="helpers__container"] button').nth(5).click()
        ])
        // Проверяем, что дизайн создался
        await newTab.waitForLoadState('load', {timeout: 25000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor() 
        
        await page.pause()
    })

    test('⊗⊗⊗ ИИ-мастерская. СОЗДАНИЕ ДИЗАЙНА из ии-фото на бесплатном тарифе. ГАЛЕРЕЯ', async ({page, context})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/gallery')
        ])              
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Логотипа аккаунта
        await dashboard.userLogo.waitFor()
        // Создаём дизайн
        const aiImage = page.locator('[class="v-responsive__content"]').first()    
        await aiImage.hover()
        await aiImage.locator('div [class="image-container_icons_icon"] button').highlight()        
        await aiImage.locator('div [class="image-container_icons_icon"] button').click()
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            page.getByText('Использовать в дизайне').click()
        ])
        // Проверяем, что дизайн создался
        await newTab.waitForLoadState('load', {timeout: 25000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor()       
        
        await page.pause()
    })

    test('⊗⊗⊗ ИИ-мастерская. СОЗДАНИЕ ДИЗАЙНА из ии-фото на бесплатном тарифе. ГАЛЕРЕЯ. ПОПАП', async ({page, context})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/gallery')
        ])       
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Логотипа аккаунта
        await dashboard.userLogo.waitFor()
        // Кликаем по сгененрированному фото
        const imgPreview = page.locator('[class="v-responsive__content"]').first()
        await imgPreview.click()
        // Ждём появления карточки фото
        const popup = page.locator('[class="dialog-wrapper"]')
        await popup.waitFor()
        // Создаём дизайн
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            popup.getByRole('button', {name: "Использовать в дизайне"}).click()
        ])
        // Проверяем, что дизайн создался
        await newTab.waitForLoadState('load', {timeout: 25000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor()       
        
        await page.pause()
    })    

    test('ИИ-мастерская. Отображение попапа платной подписки при КОПИРОВАНИИ сгененрированного фото на бесплатном тарифе', async ({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Логотипа аккаунта
        await dashboard.userLogo.waitFor()
        // Кликаем по сгененрированному фото
        await dashboard.aiImage.click()
        // Клик по кнопке копирования в попапе
        const popupDownloadBtn = page.locator('.dialog_btn-container button').nth(2)
        await popupDownloadBtn.highlight()
        await popupDownloadBtn.click()
        // Проверяем, что отображается баннер перехода на платную подписку
        await dashboard.proBanner.waitFor()
        await dashboard.proBanner.locator('button >> text=Получить бесплатную пробную версию').waitFor()
        
        await page.pause()
    })

    test('ИИ-мастерская. Отображение ВОДЯНОГО ЗНАКА на бесплатном тарифе', async({page})=>{
        const dashboard = new Dashboard(page)
        const [balance] = await Promise.all([
            dashboard.getTokenCount(),
            await page.goto('https://flyvi.dev/app/image-generator')
        ])
        // Проверяем, что количество токенов соответствует условиям отображения водяного знака                
        expect(balance, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        expect(balance, '<<<ТОКЕНОВ БОЛЬШЕ 4>>>').toBeLessThan(5)
        // Ждём отображения Логотипа аккаунта
        await dashboard.userLogo.waitFor()
        // Водяные знаки на картинках в последнем блоке
        const waterMark = page.locator('.ai-generator__history [id*="section"]').first().locator('img[alt="watermark"]')
        // Проверяем, что количество водяных знаков равно 4
        await expect(waterMark).toHaveCount(4)
        // await waterMark.highlight()
        await waterMark.first().waitFor()

        // await page.pause()
    })

    test('Эдитор. Использование ии-редактора на бесплатном тарифе', async({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        await editor.changesSavedBtn.waitFor()
        // Кликаем по фото на холсте
        await editor.decor.waitFor({timeout:10000})
        await editor.decor.click()
        // Переходим в меню ии-редактора
        await editor.aiEditorBtn.click()
        // Разворачиваем список инструментов
        await page.locator('[class="small-title mt-6 ml-5"]').getByText('Показать все').click()
        // Проверяем, что на функциях в меню отображает иконка премиума
        const waterMark = page.locator('.ai-editor .premium-label')
        await expect(waterMark).toHaveCount(16)
        // await waterMark.highlight()
        // Кликаем по кнопке Колоризации
        const colorization = page.locator('.ai-editor >> text=Колоризация')
        await colorization.highlight()
        await colorization.click()
        const banner = page.locator('.dialog-box')
        // Проверяем, что отображается баннер перехода на платную подписку
        await banner.waitFor()
        await banner.locator('button >> text=Получить бесплатную пробную версию').waitFor()        
        
        await page.pause()
    })

    test('Эдитор. Премиум-функция: ГЕНЕРАЦИЯ ЭЛЕМЕНТА', async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        // Клик по кнопке генерации Элементов
        await page.getByText('ИИ-мастерская').click()
        await page.getByText('Генератор элементов').click()   
        // Проверка отображения попапа подписки 
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить бесплатную пробную версию')
        await getTariffBtn.waitFor()

        await page.pause()
    })

    test('Эдитор. Премиум-функция: ГЕНЕРАЦИЯ ФОТО', async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        // Клик по кнопке генерации Фото
        await page.getByText('ИИ-мастерская').click()
        await page.getByText('Генератор изображений').click()   
        // Проверка отображения попапа подписки 
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить бесплатную пробную версию')
        await getTariffBtn.waitFor()

        await page.pause()
    })

    test('Эдитор. Премиум-функция: ГЕНЕРАЦИЯ ПРЕЗЕНТАЦИИ', async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/30efe81b-2f50-4d5b-a49c-96901109e782')
        await editor.changesSavedBtn.waitFor()
        // Клик по кнопке генерации Презентации
        await page.getByText('ИИ-мастерская').click()
        await page.locator('img[src="/app/_nuxt/img/b738ef8.png"]').click()  
        // Проверка отображения попапа подписки 
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить бесплатную пробную версию')
        await getTariffBtn.waitFor()

        await page.pause()
    })

    test('Эдитор. Премиум-функция: ГЕНЕРАЦИЯ ВИДЕО', async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        // Переход в видео генератор
        await page.getByText('ИИ-мастерская').click()
        await page.getByText('Генератор видео').click()        
        // Проверка отображения попапа подписки 
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить бесплатную пробную версию')
        await getTariffBtn.waitFor()

        await page.pause()
    })

    test('Эдитор. Премиум-функция: УДАЛЕНИЕ ФОНА У ЭЛЕМЕНТА', async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/30efe81b-2f50-4d5b-a49c-96901109e782')
        await editor.changesSavedBtn.waitFor()
        // Выбираем декор
        await editor.decor.click()
        // Применяем удаление фона
        await page.getByRole('button', {name: "Удалить фон"}).highlight()
        await page.getByRole('button', {name: "Удалить фон"}).click()
        // Проверка отображения попапа подписки 
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()

        await page.pause()
    })

    test('Эдитор. Премиум-функция: ЗАМЕНА ЦВЕТА ЭЛЕМЕНТА', async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/30efe81b-2f50-4d5b-a49c-96901109e782')
        await editor.changesSavedBtn.waitFor()
        // Выбираем декор
        await editor.decor.click()
        // Применяем замену цвета
        await page.getByRole('button', {name: "Смена цвета"}).highlight()
        await page.getByRole('button', {name: "Смена цвета"}).click()
        // Проверка отображения попапа подписки 
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()

        await page.pause()
    })

    test('Эдитор. Премиум-функция: Скачать дизайн в формате PPTX', async({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/30efe81b-2f50-4d5b-a49c-96901109e782')
        await editor.changesSavedBtn.waitFor()
        // Переходв в меню скачивания
        await editor.downloadBtn.click()
        // Выбираем для скачивания формат PPTX
        await page.locator('[aria-haspopup="listbox"]').click()
        await page.locator('[id*="list-item"] span').getByText('PPTX').click()
        // Проверка отображения попапа подписки 
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()

        await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ИКОНКА', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 1').nth(0)
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()

        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ВЕКТОР', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 2')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ШРИФТ', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 3')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: АНИМАЦИЯ', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 4')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test.skip('Эдитор. Скачивание премиум-элемента: АНИМАЦИЯ для декоров <<<НЕ РАБОТАЕТ!!!>>>', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 5')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ФИГУРА', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 6')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ЭЛЕМЕНТ', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 7')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ШАБЛОН', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 8')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: МАСКА', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 9')
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ФОН', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const allPagesMenu = page.locator('button >> text=Все страницы')
        await allPagesMenu.click()
        const allPages = page.locator('[role="menu"]').nth(1).locator('button >> text=Все страницы')
        await allPages.click()
        const currentPage = page.locator('[role="menu"]').nth(1).locator('button >> text=Страница 1').nth(1)
        await currentPage.click()
        const doneBtn = page.locator('[role="menu"]').nth(1).locator('button').getByText('Готово')
        await doneBtn.click()
        const downloadButton = page.locator('.site-story-download__menu button >> text=Скачать')
        await downloadButton.waitFor()
        await downloadButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Премиум-функция: ПРОЗРАЧНЫЙ ФОН', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const background = page.locator('.site-story-download__menu div >> text=Прозрачный фон')
        await background.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Премиум-функция: ОТОБРАЖЕНИЕ ВОДЯНОГО ЗНАКА', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const watermark = page.locator('.site-story-download__menu div >> text=Отображение водяного знака')
        await watermark.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Премиум-функция: ОТОБРАЖЕНИЕ ВОДЯНОГО ЗНАКА на декоре', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        await editor.changesSavedBtn.waitFor()
        // Выбираем декор
        await editor.decor.first().click()
        // Проверяем отображение водяного знака на декоре
        await page.locator('[class*="cursor-icon__45"]').first().waitFor()
        // await page.locator('[class*="cursor-icon__45"]').first().highlight()   
        
        await page.pause()
    })

    test('Эдитор. Премиум-функция: СКЕЙЛ ДИЗАЙНА ПРИ СКАЧИВАНИИ', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()
        const sizeBtn = page.locator('.site-story-download__menu').locator('text=Размер')
        await sizeBtn.waitFor()
        await sizeBtn.click({force:true})
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Премиум-функция: ИЗМЕНИТЬ РАЗМЕР ДИЗАЙНА', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        await editor.changesSavedBtn.waitFor()
        await editor.changeDesignSizeBtn.click()
        const designType = page.locator('[role="menu"] [role="option"]:has-text("Обложка для Facebook")')
        await designType.click()
        const changeButton = page.locator('[role="menu"] button >> text=Изменить').first()
        await changeButton.waitFor()
        await changeButton.click()        
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        //await page.pause()
    })

    test('Эдитор. Премиум-функция: ДЕФОРМАЦИЯ ДЛЯ ФОТО', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        // Ждём загрузку дизайна
        await editor.changesSavedBtn.waitFor({timeout: 15000})
        // Кликаем по декору
        await editor.decor.click()
        // Кликаем по кнопке Деформации
        await page.locator('.toolbarMenu').click()
        await editor.deformationBtn.waitFor()        
        await editor.deformationBtn.click()
        // Ждём отображения попапа преиум-подписки        
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        await page.pause()
    })

    test('Эдитор. Премиум-функция: УДАЛИТЬ ФОН ДЛЯ ФОТО', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        await editor.changesSavedBtn.waitFor()
        await editor.decor.click()
        const deformationButton = page.locator('#editorToolbar button').getByText('Удалить фон')
        await deformationButton.click()
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        await page.pause()
    })

    test('Эдитор. Премиум-функция: ЛАСТИК ДЛЯ ФОТО', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        // Ожидаем загрузку дизайна
        await editor.changesSavedBtn.waitFor()
        // Кликаем по декору
        await editor.decor.click()
        // Кликаем по кнопке Ластика
        await editor.eraserBtn.waitFor()        
        await editor.eraserBtn.click()
        // Ждём отображение попапа премиума
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()
        
        await page.pause()
    })

    test('Дашборд. Переход на тариф ПРО из ЛК', async({page})=>{
        const editor = new Editor(page)
        const dashboard = new Dashboard(page)
        await page.goto('https://flyvi.dev/app')
        // Клик по логотипу аккаунта
        await dashboard.userLogo.click()
        // Клик по кнопке перехода на тариф ПРО
        const drawer = page.locator('.drawer-account__menu').getByRole('button', {name: "Попробуйте Flyvi Pro"})
        await drawer.click()
        // Проверка отображения вызванного попапа подписки
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()        
        
        await page.pause()
    })

    test('Дашборд. Переход на тариф ПРО из хэдера', async({page})=>{
        const editor = new Editor(page)
        const dashboard = new Dashboard(page)
        await page.goto('https://flyvi.dev/app')
        // Клик по кнопке "Попробовать бесплатно тариф ПРО"
        const tryFreeButton = page.locator('header .try-flyvi-pro-btn')
        await tryFreeButton.waitFor()
        await tryFreeButton.click()
        // Проверка отображения вызванного попапа подписки
        const getTariffBtn = page.locator('.dialogWrapper_FVcGt button >> text=Получить 5 дней в подарок')
        await getTariffBtn.waitFor()        
        
        await page.pause()
    })

    test('Дашборд. Редактирование БРЕНДБУКА на бесплатном тарифе', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/brand')
        // Кликаем по Брендбуку в списке
        const brandbook = page.locator('.brand-list-item:has-text("Первый")')
        await brandbook.waitFor({timeout: 12000})
        await brandbook.click()
        // Кликаем в меню редактирования брендбука по кнопке "Сохранить изменения"
        const saveChangesBtn = page.locator('.header-brand-save-btn').getByText('Сохранить изменения')
        await saveChangesBtn.waitFor()
        await saveChangesBtn.click()
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()      

        // await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ЛОГО из Брендбука', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Выбираем страницу на скачивание
        await editor.choosePageToDownload(11)
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()  

        // await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ЭЛЕМЕНТ из Брендбука', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Выбираем страницу на скачивание
        await editor.choosePageToDownload(12)
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()
            
        // await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: ФОН из Брендбука', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Выбираем страницу на скачивание
        await editor.choosePageToDownload(13)
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()

        // await page.pause()
    })

    test('Эдитор. Скачивание премиум-элемента: СЕТ из Брендбука', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Выбираем страницу на скачивание
        await editor.choosePageToDownload(14)
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()

        await page.pause()
    })

    test('Эдитор. Добавление декора из БРЕНДБУКА дизайн: Лого', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Переход в Брендбук
        await page.locator('text=Брендбук').first().click()
        // Ожидание загрузки медиа в брендбуке и клик по первому элементу
        const brandbookMedia = page.locator('.flyvi-decors-drawer__list.flyvi-decors-drawer__list_open .logos-list-item-content:has(img[src*="/decors-types/uploads-images/brands-custom/"])')
        await brandbookMedia.first().waitFor({state: "visible", timeout: 10000})
        await brandbookMedia.first().click()
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()

        await page.pause()
    })

    test('Эдитор. Добавление декора из БРЕНДБУКА дизайн: Фон', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Переход в Брендбук
        await page.locator('text=Брендбук').first().click()
        // Ожидание загрузки медиа в брендбуке и клик по первому элементу
        const brandbookMedia = page.locator('.flyvi-decors-drawer__list.flyvi-decors-drawer__list_open .logos-list-item-content:has(img[src*="/decors-types/backgrounds/brands-custom/"])')
        await brandbookMedia.nth(0).waitFor({state: "visible", timeout: 10000})
        await brandbookMedia.nth(0).click()
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()

        // await page.pause()
    })

    test('Эдитор. Добавление декора из БРЕНДБУКА дизайн: Элемент', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Переход в Брендбук
        await page.locator('text=Брендбук').first().click()
        // Ожидание загрузки медиа в брендбуке и клик по первому элементу
        const brandbookMedia = page.locator('.flyvi-decors-drawer__list.flyvi-decors-drawer__list_open .logos-list-item-content:has(img[src*="/decors-types/elements/brands-custom/"])')
        await brandbookMedia.nth(0).waitFor({state: "visible", timeout: 10000})
        await brandbookMedia.nth(0).click()
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()

        await page.pause()
    })

    test('Эдитор. Добавление декора из БРЕНДБУКА дизайн: Сет', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/2e833d06-f09f-4405-ae75-88fea9dce297')
        // Переход в Брендбук
        await page.locator('text=Брендбук').first().click()
        // Ожидание загрузки медиа в брендбуке и клик по первому элементу
        const brandbookMedia = page.locator('.flyvi-decors-drawer__list.flyvi-decors-drawer__list_open [class="text-template-container"]')
        await brandbookMedia.nth(0).waitFor({state: "visible", timeout: 20000})
        await brandbookMedia.nth(0).click()
        // Ждём отображение попапа премиума
        await editor.proBanner2.waitFor()

        await page.pause()
    })

    test.skip('Дашборд. Отображение премиум иконки у Брендбука в ЛК', async ({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app')
        await page.pause()
        const brandbookFolder = page.locator('[href="/app/brand"]')
        await brandbookFolder.locator('circle[fill="#FE8743"]').waitFor()

        await page.pause()
    })

    test('Эдитор. Загрузка фото в редактор сверх лимита', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/d4e2daaf-67ef-485f-b782-cf0f2c09bdf6')
        await editor.downloadBtn.waitFor()
        // Переходим во вкладку Загрузки
        await page.locator('text="Загрузки"').click()
        // Кликаем по кнопке "Загрузить медиа"
        const [fileChooser] = await Promise.all([
            page.waitForEvent('filechooser', {timeout: 25000}),
            editor.uploadMedia.click()
        ])
        // Загружаем своё фото
        await fileChooser.setFiles('tests/resources/test1.jpg')        
        // Ждём появления попапа премиум-загрузки
        editor.proBanner.waitFor({timeout: 25000})

        await page.pause()
    })
})

test.describe('ОБЩИЕ ПО ЭДИТОРУ', ()=>{
    test.beforeEach(async({page})=>{
        page.setViewportSize({"width": 1600, "height": 900})
    })
    test.use({ storageState: 'auth/authTest.json' });                    // <<<ФАЙЛ С СОХРАНЁННОЙ СЕССИЕЙ PRO kaw-liga*>>>

    test.skip('Эдитор. Загрузка фото в редактор', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/26ac5fb7-addf-44eb-bb1e-26b9aa14c6fd')
        await page.getByText('Загрузки').click()
        await page.getByRole('button', {name: "Загрузить медиа"}).first()

        await page.pause()
    })

    test('Эдитор. Дублирование декоров', async ({page})=>{
        const editor = new Editor(page)

        await page.goto('https://flyvi.dev/app/designs/cd544fae-4e4e-4315-b606-1d47ebf9618a')
        await editor.changesSavedBtn.waitFor()
        // Заглушка для отработки сокета
        await page.getByText('Папки').click()
        await page.getByText('Стили').click()
        // Выбираем группировку декоров
        await editor.decor.first().click({force: true})
        await editor.decor.first().click({button: "right", force: true})
        // Дублируем декоры
        await page.getByText('Дублировать').click()
        // Проверяем, не появилась ли ошибка
        const errorMsg = page.locator('.Vue-Toastification__toast.Vue-Toastification__toast--error.bottom-right')
        await expect(errorMsg, '<<<ВЫЛЕТАЕТ ОШИБКА>>>').toBeHidden() 
        // Удаляем дубликат
        await page.keyboard.press('Delete')
        // Заглушка для отработки сокета
        await page.getByText('Папки').click()

        await page.pause()
    })
    
    test('Эдитор. Генерация фото ИИ', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/26ac5fb7-addf-44eb-bb1e-26b9aa14c6fd')        
        await editor.downloadBtn.waitFor({timeout: 10000})                                     // Отображение кнопки СКАЧАТЬ ДИЗАЙН
        await page.locator('.flyvi-decors-drawer__menu_wrapper >> text=ИИ-мастерская').click() // Открыть меню ИИ-Генератора
        // Перход в ФОТО-генератор
        await page.locator('.tabs div').first().click()
        const balanceResponse = await page.waitForResponse('**/api/tokens/balance')            // Апишка баланса токенов
        const balance = await balanceResponse.json()
        // console.log('<<<<BALANCE>>>', balance)
        await expect(balance.monthly_tokens+balance.permanent_tokens, '<<<НЕДОСТАТОЧНО ТОКЕНОВ - АПИ>>>').toBeGreaterThan(0) 
        let tokens = page.locator('.tokens-count_container_count')              // Счётчик токенов для генерации
        const previewImg = page.locator('.image-grid img[src*="/ai-history/"]') // Превьюшка первого фото ИИ
        const genInput = page.locator('textarea')                               // Инпут для промпта
        const genBtn = page.getByRole('button', {name: "Сгенерировать изображение"}) // Кнопка генерации ФОТО ИИ
        const AISize = page.locator('.dropdown-toggle').nth(1)                       // Меню выбора размеров
        const AIStyle = page.locator('.dropdown-toggle').nth(0)                      // Меню выбора стиля генерации           
        await genInput.fill('Большой ядерный взрыв')                                 // Ввод промпта
        await AISize.click()
        await page.locator('.dropdown-item >> text=9:16 (576 x 1024)').click()      // Выбор размера генерируемой картинки
        await AIStyle.click()
        await page.locator('.dropdown-item >> text=Фотогламур').click()             // Выбор стиля генерируемой картинки
        await expect(tokens).toBeVisible()
        let text = await tokens.innerText()       
        const tokenCounter = parseInt(text)                                         // Счётчик токенов
        if(tokenCounter < 1) {
            throw new Error('<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>')}                          // Вылетает ошибка, если токенов осталось меньше 1
        await expect (genBtn).toBeVisible()                                         // Отображение кнопки начала Генерации
        await genBtn.click()                                                        // Клик по кнопке ГЕНЕРАЦИИ
        await previewImg.first().waitFor({ state: "visible", timeout: 15000 })      // Ожидаем появление превьюшек
        for (let i = 0; i < 4; i++) {
            await page.locator('.image-grid img[src*="/ai-history/"]').nth(i).waitFor()
        }
        const countImg1 = await page.$$('.image-grid img[src*="/ai-history/"]')
        await expect (countImg1.length).toEqual(4)
        const countImg2 = await page.$$eval('.image-grid img[src*="/ai-history/"]', (img) => img.length)
        await expect (countImg2).toEqual(4)       
        const imgs = page.locator('.image-grid img[src*="/ai-history/"]')
        const count = await imgs.count()
        await expect(count).toBe(4)
        tokens = page.locator('.tokens-count_container_count')
        text = await tokens.innerText()  
        const newTokenCounter = parseInt(text)              // Счётчик токенов после генерации
        await expect(newTokenCounter).toBe(tokenCounter-1)  // Проверка, что токены потратились

        await page.pause()
    })

    test('Эдитор. Скачивание дизайна JPG', async ({page})=>{
        const editor = new Editor(page)

        const responses: Response[] = []                        // Массив с ответами АПИ скачивания дизайна
        page.on('response', async resp=>{
            if(resp.url().includes('/download-status')){
                responses.push(resp)}                           // Перехват всех ответов АПИ скачивания
        })
        await page.goto('https://flyvi.dev/app/designs/26ac5fb7-addf-44eb-bb1e-26b9aa14c6fd')
        await editor.changesSavedBtn.waitFor()
        await editor.downloadBtn.click()                        // Клик по кнопке СКАЧАТЬ
        const designType = page.locator('.site-story-download__menu [role="button"] >> text=PNG')
        await designType.click()                                // Клик по меню выбора формата дизайна
        await page.locator('text = JPG').click()                // Выбор формата  JPG
        const menuDownloadBtn = page.locator('.site-story-download__menu button >> text = Скачать')
        await menuDownloadBtn.click()                           // Скачать дизайн
        await editor.continueBtn.waitFor({timeout:18000})       // Ожидание появления меню после скачивания дизайна
        const lastResp = responses[responses.length-1]          // Последний ответ АПИ
		const respBody = await lastResp.json()                  // Парсим ответ
        expect(respBody.status).toEqual('DONE')                 // Проверка, что по АПИ приходит стаутс DONE

        await page.pause() 
    })

    test('Дашборд. Создание дизайна - История Instagram', async ({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app')
        // Создание дизайна
        await dashboard.createDesignBtn.waitFor()
        await dashboard.createDesignBtn.click()
        // Выбираем раздел
        // await page.locator('#dbTags').getByText('Instagram').click()
        // Выбираем дизайн-тайп для создания
        await page.locator('.design-types-cards .design-types-card').getByText('История Instagram').click()
        // Проверка, что открылся редактор
        await page.waitForURL('**/designs/*')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.downloadBtn.waitFor()

        await page.pause()
    })

    test('Дашборд. Создание дизайна через попап', async ({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app')
        // Вызов попапа
        await dashboard.createDesignBtn.waitFor()
        await dashboard.createDesignBtn.click()
        // Вводим запрос в инпут
        await dashboard.createDesignDialog.locator('input[type="text"]').fill('логотип')
        // Проверяем количество найденных элементов
        const cards = dashboard.createDesignDialog.locator('.design-types-card__icon')
        expect(await cards.count()).toBeGreaterThan(1)
        // Выбираем дизайн-тайп для создания
        await cards.nth(3).click()
        // Проверка, что открылся редактор
        await page.waitForURL('**/designs/*')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.downloadBtn.waitFor()

        await page.pause()
    })

    test('Папки. Создание дизайна из шаблона в папке', async ({page, context})=>{
        const dashboard = new Dashboard(page)
        // Переход в раздел ПАПКИ
        await page.goto('https://flyvi.dev/app/folders')
        // Переход в папку юзера      
        await page.getByRole('link', {name: "456"}).click()
        // Ожидаем загрузки списка шаблонов
        await page.locator('.folders-section-title:has-text("Шаблоны")').waitFor({timeout: 15000})
        // Создаём дизайн
        const template = page.locator('.v-responsive__content').first()        
        const [newTab] = await Promise.all([
            context.waitForEvent('page', {timeout: 20000}),
            template.click()
        ])
        // Проверяем, что открылся Эдитор
        await newTab.locator('[id="editorHeader"]').getByRole('button', {name: "Изменения сохранены"}).waitFor()
        await newTab.locator('[id="editorHeader"]').getByRole('button', {name: "Скачать"}).waitFor()

        // await page.pause()
    })

    test('Дашборд. Создание дизайна по своим размерам', async ({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        // Переход на Дашборд
        await page.goto('https://flyvi.dev/app')
        const designList = page.locator('.stories-list .v-responsive__content').first()
        await designList.waitFor()
        // Клик по созданию дизайна по своим размерам
        const customSizeButton = page.locator('.categories__item.item:has-text("Свой размер")')
        await customSizeButton.click()
        // Вводим размеры в попапе создания дизайна
        const widthInput = page.locator('.create-design-dialog .v-input__control').nth(0).locator('input')
        await widthInput.clear()
        await widthInput.fill('2222')
        const height = page.locator('.create-design-dialog .v-input__control').nth(1).locator('input')
        await height.clear()
        await height.fill('2222')
        // Создание дизайна
        const createCustomDesignButton = page.locator('.create-design-dialog').getByRole('button', {name: "Создать дизайн"})
        await createCustomDesignButton.click()
        // Проверка, что открылся редактор
        await page.waitForURL('**/designs/*')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.downloadBtn.waitFor()
        await editor.canvas.isVisible()
        const designSize = await editor.canvas.evaluate(el=>{
            return {
                height: el.clientHeight,
                width: el.clientWidth}
        })
        expect(designSize.height).toEqual(2222)
        expect(designSize.width).toEqual(2222)        

        await page.pause()
    })

    test('Дашборд. Создание дизайна по своим размерам через попап', async ({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        // Переход на Дашборд
        await page.goto('https://flyvi.dev/app')
        const designList = page.locator('.stories-list .v-responsive__content').first()
        await designList.waitFor()
        // Вызов попапа создания дизайна
        await dashboard.createDesignBtn.click()
        // Клик по кнопке создания дизайна по своим размерам
        await page.locator('.design-types-card:has-text("Свой размер") .design-types-card__icon').click()        
        // Вводим размеры
        const widthInput = dashboard.createDesignDialog.locator('input').first()
        await widthInput.clear()
        await widthInput.fill('2222')
        const height = dashboard.createDesignDialog.locator('input').nth(1)
        await height.clear()
        await height.fill('2222')
        // Создание дизайна
        const createCustomDesignButton = dashboard.createDesignDialog.getByRole('button', {name: "Создать дизайн"})
        await createCustomDesignButton.click()
        // Проверка, что открылся редактор
        await page.waitForURL('**/designs/*')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.downloadBtn.waitFor()
        await editor.canvas.isVisible()
        const designSize = await editor.canvas.evaluate(el=>{
            return {
                height: el.clientHeight,
                width: el.clientWidth}
        })
        expect(designSize.height).toEqual(2222)
        expect(designSize.width).toEqual(2222)        

        await page.pause()
    })

    test('Дашборд. Создание дизайна из загруженного фото', async({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        // Клик по кнопке "Редактировать фото" и загрузка своего фото
        const [fileChooser] = await Promise.all([
            page.waitForEvent('filechooser'),            
            page.locator('.categories__item.item').getByText("Загрузить фото").click()
        ])        
        await fileChooser.setFiles('tests/resources/test2.jpg')
        // Проверка, что открылся дизайн
        await editor.changesSavedBtn.waitFor({timeout: 25000}) 
        // Проверка, что в дизайне есть фото
        await editor.decor.waitFor()    

        await page.pause()
    })

    test('Дашборд. Создание дизайна из загруженного фото через попап', async({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        // Вызов попапа
        await dashboard.createDesignBtn.click()
        // Загрузка своего фото        
        const [fileChooser] = await Promise.all([
            page.waitForEvent('filechooser'),            
            dashboard.createDesignDialog.getByText("Загрузить изображение").click()
        ])        
        await fileChooser.setFiles('tests/resources/test2.jpg')
        // Проверка, что открылся дизайн
        await editor.changesSavedBtn.waitFor({timeout: 25000}) 
        // Проверка, что в дизайне есть фото
        await editor.decor.waitFor()    

        await page.pause()
    })

    test("Дашборд. Импорт из PPTX", async({page, context})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        // Переход на Дашборд
        await page.goto('https://flyvi.dev/app')
        // Клик по кнопке конвертации презы и выбираем сам файл
        const pptxImport = page.locator('.categories-wrapper .categories__item.item:has-text("Импорт из PPTX")')
        await pptxImport.waitFor()
        const [uploadFile] = await Promise.all([
            page.waitForEvent('filechooser'),
            pptxImport.click()
        ])
        // Проверяем, что открывается Редактор
        await Promise.all([
            editor.downloadBtn.waitFor({timeout: 45000}),
            uploadFile.setFiles('tests/resources/HHH.pptx')
        ])
        // Проверка отображения картинки в созданном дизайне
        await editor.decor.locator('img[src*="/brands-custom/"]').waitFor()
        
        await page.pause()
    })

    test("Дашборд. Импорт из PPTX через попап", async({page, context})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        // Переход на Дашборд
        await page.goto('https://flyvi.dev/app')
        // Открываем попап
        await dashboard.createDesignBtn.click()
        // Клик по кнопке конвертации презы и выбираем сам файл
        const pptxImport = dashboard.createDesignDialog.getByText('Импорт из PowerPoint')
        await pptxImport.waitFor()
        const [uploadFile] = await Promise.all([
            page.waitForEvent('filechooser'),
            pptxImport.click()
        ])
        // Проверяем, что открывается Редактор
        await Promise.all([
            editor.downloadBtn.waitFor({timeout: 45000}),
            uploadFile.setFiles('tests/resources/HHH.pptx')
        ])
        // Проверка отображения картинки в созданном дизайне
        await editor.decor.locator('img[src*="/brands-custom/"]').waitFor()
        
        await page.pause()
    })

    test.skip('Дашборд. ИИ-Расслоёнка', async({page})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        // Переход на Дашборд
        await page.goto('https://flyvi.dev/app')
        // Клик по кнопке ИИ-Расслоения и выбираем сам файл
        const pptxImport = page.locator('.slick-track').getByText('ИИ-Расслоенка')
        await pptxImport.waitFor()
        const [uploadFile] = await Promise.all([
            page.waitForEvent('filechooser'),
            pptxImport.click()
        ])
        // Проверяем, что открывается Редактор
        await Promise.all([
            editor.downloadBtn.waitFor({timeout: 55000}),
            uploadFile.setFiles('tests/resources/test3.png')
        ])
        // Проверка отображения картинки в созданном дизайне
        await expect(editor.decor).toHaveCount(2)
        
        await page.pause()
    })

    test('Мэйн. Создание дизайна из шаблона', async({page, context})=>{
        const main = new MainPage(page)
        // Переход на Мэйн
        await page.goto('https://flyvi.dev/ru/templates')
        // Проверка отображения КАПЧИ              
        if (await page.locator('iframe[src*="https://smartcaptcha.yandexcloud.net/advanced"]').isVisible())
        {
            const frame = page.locator('iframe[src*="https://smartcaptcha.yandexcloud.net/advanced"]').contentFrame()            
            await frame.getByTestId('close-button').click()
        }
        // Поиск по шаблонам
        await main.templateSearch.waitFor()
        await main.templateSearch.fill('кулверк')
        await page.keyboard.press('Enter')
        // Кликаем по одному из найденных шаблонов
        const searchResult = page.locator('._1gypXs')
        await searchResult.waitFor()
        // Создаём дизайн
        const template = page.getByAltText('КУЛВЕРК')        
        await template.nth(5).click()

        const [newTab] = await Promise.all([
            context.waitForEvent('page', {timeout: 25000}),            
            page.locator('a:has-text("Использовать в дизайне")').click()
        ])
        await newTab.waitForLoadState('load')

        await page.pause()        
    })

    test('Дашборд. Создание WEB-STORY', async ({page, context})=>{
        const dashboard = new Dashboard(page)
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app')
        await dashboard.createDesignBtn.waitFor()
        // Переход в раздел Веб-стори
        await page.locator('.v-navigation-drawer__content').getByRole('button', {name: "Web-сторис"}).click()
        await page.locator('a[href="/app/stories"]').click()
        const createStoryButton = page.getByRole('button', {name: 'Создать web-сторис'})
        // ПЕРЕХОД НА НОВУЮ ВКЛАДКУ
        const [newTab] = await Promise.all([
            context.waitForEvent('page', {timeout: 25000}),
            createStoryButton.click() // Клик по кнопке
      ])
        const publishButton = newTab.locator('#editorHeader button >> text=Опубликовать на сайте')
        const chooseAlbumButton = newTab.locator('#editorHeader button >> text=Выбрать альбом')
        await publishButton.isVisible({timeout: 25000})
        await chooseAlbumButton.isVisible()
        await publishButton.click({timeout: 25000})

        await newTab.pause()
    })

    test('Дашборд. Создание ДОСКИ', async ({page, context})=>{
        const dashboard = new Dashboard(page)        
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        await dashboard.createDesignBtn.waitFor()        
        // Создание ДОСКИ
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            page.locator('.categories-wrapper .categories__item.item.c:has-text("Доска")').click()  // Клик по кнопке
        ])
        // Проверяем, что отображается кнопка Доступа и название дизайна
        const accessBtn = newTab.locator('#editorHeader button:has-text("Выбрать альбом")')        
        await accessBtn.isVisible({timeout: 25000})        
        const designName = newTab.locator('[id="editorHeader"]')
        await expect(designName).toContainText(/доска/, {timeout: 30000})

        await newTab.pause()
    })

    test('Эдитор. Изменение размера дизайна', async({page})=>{
        const editor = new Editor(page)
        let oldWidth, newWidth
        const randomNumber = Math.floor(100 + Math.random() * 900)

        await page.goto('https://flyvi.dev/app/designs/117333c7-8445-472c-9daa-c5a34d1df3d3')
        await editor.changesSavedBtn.isVisible()
        oldWidth = await editor.canvas.evaluate(el=>el.clientWidth)
        await editor.changeDesignSizeBtn.click()
        const setSizeButton = page.locator('button >> text=Настраиваемый размер')
        await setSizeButton.click()
        const widthInput = page.locator('.change-size-actions input').first()
        await widthInput.clear()
        await widthInput.fill('1'+randomNumber)
        const changeSizeButton = page.locator('.change-size-actions button >> text=Изменить').first()
        // await changeSizeButton.highlight()
        await changeSizeButton.click()
        newWidth = await editor.canvas.evaluate(el => el.clientWidth)
        await expect(oldWidth).not.toEqual(newWidth)

        // await page.pause()
    })

    test('Эдитор. УДАЛЕНИЕ ФОНА У ФОТО АПЛОАД', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/89b9ce64-b955-4dc4-90a9-5c40a0d79ad8')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.decor.locator('img[src*="uploads"]').click({force:true})                  // Клик по декору на холсте
        await editor.deleteBgBtn.click()                                                       // Удаляем фон
        await page.locator('.loading-blur-screen').waitFor({state: 'detached', timeout:10000}) // Ожидание завершения процесса
        const noBgImg = editor.canvas.locator('[src*="no-bg"]')
        await noBgImg.waitFor({timeout:10000})                                                 // Ждем, пока на холсте не появится фото БЕЗ фона
        // await page.pause()
        const originalImg = page.locator('text="Оригинал"') 
        await originalImg.click()                                                              // Возвращаем оригинал фото
        // Проверяем, что на холсте появился оригинал фото        
        await editor.decor.locator('img:not([src*="no-bg"])[src*="uploads-images"]').waitFor()        
        const icon = page.locator('img[src*="icon8-icons"]')
        await icon.click()                                                                     // Кликаем по иконке на холсте

        await page.pause()
    })

    test('Эдитор. УДАЛЕНИЕ ФОНА У ФОТО ИИ', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/90fe4ab0-a974-4c0c-9a6e-549034b70443')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.decor.locator('img[src*="ai-text2img"]').click({force:true})              // Клик по декору на холсте
        await editor.deleteBgBtn.click()                                                       // Удаляем фон
        await page.locator('.loading-blur-screen').waitFor({state: 'detached', timeout:10000}) // Ожидание завершения процесса
        const noBgImg = editor.canvas.locator('[src*="no-bg"]')
        await noBgImg.waitFor({timeout:10000})                                                 // Ждем, пока на холсте не появится фото БЕЗ фона
        const originalImg = page.locator('text="Оригинал"') 
        await originalImg.click()                                                              // Возвращаем оригинал фото
        // Проверяем, что на холсте появился оригинал фото        
        await editor.decor.locator('img:not([src*="no-bg"])[src*="/ai-text2img"]').waitFor() 
        const icon = page.locator('img[src*="icon8-icons"]')
        await icon.click()                                                                     // Кликаем по иконке на холсте

        await page.pause()
    })

    test('Эдитор. УДАЛЕНИЕ ФОНА У ФОТО АНСПЛЭШ', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/845323a0-41d6-4152-867e-835a52b5d40e')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.decor.locator('img[src*="unsplash"]').click({force:true})                 // Клик по декору на холсте
        await editor.deleteBgBtn.click()                                                       // Удаляем фон
        await page.locator('.loading-blur-screen').waitFor({state: 'detached', timeout:10000}) // Ожидание завершения процесса
        const noBgImg = editor.canvas.locator('[src*="no-bg"]')
        await noBgImg.waitFor({timeout:10000})                                                 // Ждем, пока на холсте не появится фото БЕЗ фона
        const originalImg = page.locator('text="Оригинал"') 
        await originalImg.click()                                                              // Возвращаем оригинал фото
        // Проверяем, что на холсте появился оригинал фото        
        await editor.decor.locator('img:not([src*="no-bg"])[src*="/unsplash"]').waitFor() 
        const icon = page.locator('img[src*="icon8-icons"]')
        await icon.click()                                                                     // Кликаем по иконке на холсте

        // await page.pause()
    })

    test.skip('Эдитор. УДАЛЕНИЕ ФОНА У SVG-ЭЛЕМЕНТА', async({page})=>{
        const editor = new Editor(page)
        await page.goto('https://flyvi.dev/app/designs/845323a0-41d6-4152-867e-835a52b5d40e')
        await editor.changeDesignSizeBtn.waitFor()
        await editor.decor.locator('img[src*="unsplash"]').click({force:true})                 // Клик по декору на холсте
        await editor.deleteBgBtn.click()                                                       // Удаляем фон
        await page.locator('.loading-blur-screen').waitFor({state: 'detached', timeout:10000}) // Ожидание завершения процесса
        const noBgImg = editor.canvas.locator('[src*="no-bg"]')
        await noBgImg.waitFor({timeout:10000})                                                 // Ждем, пока на холсте не появится фото БЕЗ фона
        const originalImg = page.locator('text="Оригинал"') 
        await originalImg.click()                                                              // Возвращаем оригинал фото
        // Проверяем, что на холсте появился оригинал фото        
        await editor.decor.locator('img:not([src*="no-bg"])[src*="/unsplash"]').waitFor() 
        const icon = page.locator('img[src*="icon8-icons"]')
        await icon.click()                                                                     // Кликаем по иконке на холсте

        // await page.pause()
    })
    
    test('Эдитор. Колоризация изображения', async({page})=>{
        const editor = new Editor(page)          
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        await editor.decor.waitFor()
        // Получаем сслыку фото до генерации
        let oldImg: string | null = await editor.decor.locator('img').getAttribute('src')
        // Кликаем по первому фото в дизайне
        await editor.decor.click()
        // Кликаем по кнопке ИИ-редактора в тулбаре
        const [api] = await Promise.all([
            page.waitForResponse('**/api/tokens/balance'),
            editor.aiEditorBtn.click()
        ])        
        // Разворачиваем список инструментов
        await page.locator('[class="small-title mt-6 ml-5"]').getByText('Показать все').click()
        // Проверяем, что баланс токенов больше 0        
        const apiJson = await api.json()
        let oldCount: number = apiJson.monthly_tokens + apiJson.permanent_tokens
        expect(oldCount).toBeGreaterThan(0)
        // Применяем редактирование
        await page.locator('text=Колоризация').click()
        const loader = page.locator('.story-editor .preloader')
        await loader.waitFor()
        await expect(loader).toBeHidden({timeout:30000})
        // Проверяем, что отображается изменённое изображение             
        await expect(async ()=>{
            let newImg: string | null = await editor.decor.locator('img').getAttribute('src') 
            expect(oldImg).not.toEqual(newImg)
        }).toPass({timeout: 10000})
        // Проверяем, что токены потратились
        await expect(async()=>{
            const tokens = await editor.tokensCountAiEditor
            let newCount: number = Number(await tokens.textContent())
            expect(newCount).toEqual(oldCount-1)
        }).toPass({timeout:10000})

        await page.pause()
    })

    test('Эдитор. Улучшение качества', async({page})=>{
        const editor = new Editor(page)
        let newCount: number
        let oldImg: string | null, newImg: string | null
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        // Фиксируем ссылку на фото до ии-редактора
        oldImg = await editor.decor.locator('img').getAttribute('src')
        // Кликаем по первому фото в дизайне
        await editor.decor.click({force:true})
        // Кликаем по кнопке ИИ-редактора в тулбаре
        const [oldCount] = await Promise.all([
            editor.getTokenCountApi(),
            editor.aiEditorBtn.click()
        ])        
        // Разворачиваем список инструментов
        await page.locator('[class="small-title mt-6 ml-5"]').getByText('Показать все').click()
        // Проверяем, что баланс токенов больше 0        
        expect(oldCount).toBeGreaterThan(0)
        // Применяем редактирование
        await page.locator('text=Улучшить качество').click()
        const loader = page.locator('.story-editor .preloader')
        await loader.waitFor()
        // Проверяем, что токены потратились
        await expect(async ()=>{
            newCount = await editor.getTokenCountApi()
            expect(newCount).toEqual(oldCount-1)
        }).toPass({timeout: 30000})               
        // Проверяем, что отображается изменённое изображение                
        await expect(loader).toBeHidden({timeout:10000})        
        await expect(async()=>{
            newImg = await editor.decor.locator('img').getAttribute('src')
            expect(oldImg).not.toEqual(newImg)
        }).toPass({timeout:10000})  

        await page.pause()
    })

    test('Эдитор. Удаление фона', async({page})=>{
        const editor = new Editor(page)
        let oldCount: number, newCount: number
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        // Кликаем по первому фото в дизайне
        await editor.decor.locator('img[src*="/uploads-images/"]').click({force:true})
        // Кликаем по кнопке ИИ-редактора в тулбаре
        await editor.aiEditorBtn.click()
        // Проверяем, что баланс токенов больше 0        
        oldCount = await editor.getTokenCountApi()
        expect(oldCount).toBeGreaterThan(0)
        // Применяем редактирование
        await page.locator('.ai-editor__main_choose-styles_list_item:has-text("Удалить фон")').click()
        const loader = page.locator('.story-editor .preloader')
        await loader.waitFor()
        // Проверяем, что токены потратились
        await expect(async()=>{
            newCount = await editor.getTokenCountApi()
            expect(oldCount).toEqual(newCount+1)
        }).toPass({timeout: 10000})        
        // Ждём завершения редактирования
        await expect(loader).toBeHidden({timeout:10000})
        // Клик по кнопке "Без фона"
        const noBgPreview = page.locator('text=Без фона')
        await noBgPreview.click()
        // Проверяем, что отображается изменённое изображение
        const newImg = page.locator('.story-box-inner__wrapper img[src*="-no-bg"]')
        await newImg.waitFor({timeout:15000})        
        // Возвращаем оригинал фото
        await page.locator('text=Оригинал').click()
        // Проверяем, что оригинал снова в дизайне
        await editor.decor.locator('[data-decor-type="UPLOAD-IMAGE"] img:not([src*="no-bg"])').waitFor()
        // await editor.decor.locator('img[src*="/icon8-icons"]').click()
        
        await page.pause()
    })

    test('Эдитор. Дорисовка изображения', async({page})=>{
        const editor = new Editor(page)
        let newCount: number
        let oldImg: string | null, newImg: string | null
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        // Фиксируем фото до редактирования
        oldImg = await editor.decor.locator('img').getAttribute('src')
        // Кликаем по первому фото в дизайне
        await editor.decor.click({force:true})
        // Кликаем по кнопке ИИ-редактора в тулбаре
        const [oldCount] = await Promise.all([
            editor.getTokenCountApi(),
            editor.aiEditorBtn.click()
        ]) 
        // Проверяем, что баланс токенов больше 0        
        expect(oldCount).toBeGreaterThan(0)
        // Раскрываем меню ИИ-инструментов
        await page.locator('.small-title.mt-6.ml-5 span:has-text("Показать все")').click()
        // Применяем редактирование
        await page.locator('.ai-editor__main_choose-styles_list_item:has-text("Дорисовать изображение")').click()
        // Выбираем формат дорисовки 16:9
        const format169 = page.locator('.ai-editor_menu__format:has(div[style="aspect-ratio: 9 / 16;"])')
        await format169.click()
        // Выполняем дорисовку
        const startBtn = page.getByRole('button', {name:"Дорисовать изображение"})
        await startBtn.click()
        const loader = page.locator('.ai-editor__main_canvas .preloader')
        await loader.waitFor()
        // Проверяем, что токены потратились
        await expect(async () =>{
            newCount = await editor.getTokenCountApi()            
            expect(newCount).toEqual(oldCount-1) 
        }).toPass({timeout: 30000})
        // Ждём, пока пропадёт баннер прогресса
        await expect(loader).toBeHidden({timeout:15000})
        // Клик по ПРИМЕНИТЬ
        const acceptBtn = page.locator('text=Применить')
        await acceptBtn.click()
        // Проверяем, что отображается изменённое изображение в дизайне        
        await expect(async()=>{
            newImg = await editor.decor.locator('img').getAttribute('src')
            expect(oldImg).not.toEqual(newImg)
        }).toPass({timeout: 10000}) 

        await page.pause()
    })

    test('ДАШБОРД. Создание дизайна с превышением максимально допустимого размера ШИРИНЫ', async({page})=>{
        const dashboard = new Dashboard(page)
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        await dashboard.createDesignBtn.waitFor()
        // Клик по кнопке "Задать свой размер"
        await page.locator('.categories-wrapper [data-dashboard-navigation-hint="custom-format"]:has-text("Свой размер")').click()
        const widthInput = page.locator('.create-design-dialog input').first()
        const createDesignBtn = page.locator('.create-design-dialog').getByRole('button', {name: "Создать дизайн"})
        // Ввод в инпут ШИРИНЫ значения больше допустимого
        await widthInput.clear()
        await widthInput.fill('3001')
        // Клик по кнопке "Создать дизайн"
        await createDesignBtn.click()
        // Проверка, что появился баннер с ошибкой
        const errorBanner = page.locator('.Vue-Toastification__container.top-right:has-text("Ширина дизайна должна быть")')
        await errorBanner.waitFor()
        await createDesignBtn.waitFor()

        // await page.pause()
    })

    test('ДАШБОРД. Создание дизайна с превышением максимально допустимого размера ВЫСОТЫ', async({page})=>{
        const dashboard = new Dashboard(page)
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        await dashboard.createDesignBtn.waitFor()
        // Клик по кнопке "Задать свой размер"
        await page.locator('.categories-wrapper [data-dashboard-navigation-hint="custom-format"]:has-text("Свой размер")').click()
        const widthInput = page.locator('.create-design-dialog input').nth(1)
        const createDesignBtn = page.locator('.create-design-dialog').getByRole('button', {name: "Создать дизайн"})
        // Ввод в инпут ВЫСОТЫ значения больше допустимого
        await widthInput.clear()
        await widthInput.fill('3001')
        // Клик по кнопке "Создать дизайн"
        await createDesignBtn.click()
        // Проверка, что появился баннер с ошибкой
        const errorBanner = page.locator('.Vue-Toastification__container.top-right:has-text("Высота дизайна должна быть")')
        await errorBanner.waitFor()
        await createDesignBtn.waitFor()

        await page.pause()
    })

    test('ДАШБОРД. Создание дизайна с ШИРИНОЙ меньше допустимого значения', async({page})=>{
        const dashboard = new Dashboard(page)
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        await dashboard.createDesignBtn.waitFor()
        // Клик по кнопке "Задать свой размер"
        await page.locator('.categories-wrapper [data-dashboard-navigation-hint="custom-format"]:has-text("Свой размер")').click()
        const widthInput = page.locator('.create-design-dialog input').first()
        const createDesignBtn = page.locator('.create-design-dialog').getByRole('button', {name: "Создать дизайн"})
        // Ввод в инпут ШИРИНЫ значения меньше допустимого
        await widthInput.clear()
        await widthInput.fill('49')
        // Клик по кнопке "Создать дизайн"
        await createDesignBtn.click()
        // Проверка, что появился баннер с ошибкой
        const errorBanner = page.locator('.Vue-Toastification__container.top-right:has-text("Ширина дизайна должна быть")')
        await errorBanner.waitFor()
        await createDesignBtn.waitFor()

        // await page.pause()
    })

    test('ДАШБОРД. Создание дизайна с ВЫСОТОЙ меньше допустимого значения', async({page})=>{
        const dashboard = new Dashboard(page)
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        await dashboard.createDesignBtn.waitFor()
        // Клик по кнопке "Задать свой размер"
        await page.locator('.categories-wrapper [data-dashboard-navigation-hint="custom-format"]:has-text("Свой размер")').click()
        const widthInput = page.locator('.create-design-dialog input').nth(1)
        const createDesignBtn = page.locator('.create-design-dialog').getByRole('button', {name: "Создать дизайн"})
        // Ввод в инпут ВЫСОТЫ значения меньше допустимого
        await widthInput.clear()
        await widthInput.fill('49')
        // Клик по кнопке "Создать дизайн"
        await createDesignBtn.click()
        // Проверка, что появился баннер с ошибкой
        const errorBanner = page.locator('.Vue-Toastification__container.top-right:has-text("Высота дизайна должна быть")')
        await errorBanner.waitFor()
        await createDesignBtn.waitFor()

        // await page.pause()
    })

    test('Дашборд. Поиск по шаблонам', async({page})=>{
        const dashboard = new Dashboard(page)
        const prompt = 'кулверт'
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/app')
        // Поиск по шаблонам
        await dashboard.templateSearch.waitFor()
        await dashboard.templateSearch.fill(prompt)
        await page.keyboard.press('Enter')
        // Проверка, что по запросу нашлись шаблоны
        const searchResult = page.locator('.header_8GPuj')
        await searchResult.waitFor()
        const searchResultPrompt: string = await searchResult.locator('h2').innerText()
        const searchResultCount: number = await searchResult.locator('p').evaluate(el=> parseInt(el.textContent, 10))    
        expect(searchResultPrompt).toContain(prompt)
        expect(searchResultCount).toBeGreaterThan(0)

        await page.pause()
    })

    test('Дашборд. Поиск по шаблонам в рекомендациях', async({page})=>{
        const dashboard = new Dashboard(page)
        const prompt = 'тест'
        // Переход в Рекомендации
        await page.goto('https://flyvi.dev/app/recommendations')
        // Поиск по шаблонам
        await dashboard.templateSearch.waitFor()
        await dashboard.templateSearch.fill(prompt)
        await page.keyboard.press('Enter')
        // Проверка, что по запросу нашлись шаблоны
        const searchResult = page.locator('.header_8GPuj')
        await searchResult.waitFor()
        const searchResultPrompt: string = await searchResult.locator('h2').innerText()
        const searchResultCount: number = await searchResult.locator('p').evaluate(el=> parseInt(el.textContent, 10))    
        expect(searchResultPrompt).toContain(prompt)
        expect(searchResultCount).toBeGreaterThan(0)

        await page.pause()
    })

    test('Мэйн. Поиск по шаблонам', async({page})=>{        
        const main = new MainPage(page)
        const prompt = 'слаг'
        // Переход в Дашборд
        await page.goto('https://flyvi.dev/ru/templates')
        // Поиск по шаблонам
        await main.templateSearch.waitFor()
        await main.templateSearch.fill(prompt)
        await page.keyboard.press('Enter')
        // Проверка, что по запросу нашлись шаблоны
        const searchResult = page.locator('._1gypXs')
        await searchResult.waitFor()
        const searchResultPrompt: string = await searchResult.locator('h2').innerText()
        const searchResultCount: number = await searchResult.locator('p').evaluate(el=> parseInt(el.textContent, 10))
        expect(searchResultPrompt).toContain(prompt)
        expect(searchResultCount).toBeGreaterThan(0)

        await page.pause()
    })

    test('Эдитор. Поиск по шаблонам', async ({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        // Ождиание подгрузки шаблонов в левом меню
        const templatesList = page.locator('.content_iAKDM [style*="decors-types/templates/"]')
        await expect(templatesList.first(), "<<<ШАБЛОНЫ НЕ НАЙДЕНЫ>>>").toBeVisible({timeout: 15000})        
        // Поиск по шаблонам
        const templatesInput = page.getByPlaceholder('Поиск шаблонов')
        await templatesInput.waitFor()
        await templatesInput.fill('кулверт')
        await page.keyboard.press('Enter')
        // Проверка, что появились результаты поиска
        await page.locator('.title_xLixx').first().waitFor({state: "hidden"})
        const templatesSearch = page.locator('.list_XCx5H [style*="decors-types/templates/"]')
        await templatesSearch.first().waitFor({timeout: 15000})
        const templatesCount: number = await templatesSearch.count()
        expect(templatesCount).toBeGreaterThan(0)
        const notFoundMessage = page.locator('[class="message-not-found"]')
        // await notFoundMessage.waitFor({state: "hidden"})
        await expect(notFoundMessage, '<<<Ничего не найдено!!!>>>').not.toBeVisible()

        await page.pause()
    })

    test('Эдитор. Поиск по Шрифтам', async({page})=>{
        const editor = new Editor(page)
        // Переходим в дизайн
        await page.goto('https://flyvi.dev/app/designs/78a52d6e-ad88-44a3-946c-b7591d968cb1')
        await editor.changesSavedBtn.waitFor()
        // Кликаем по текстовому декору
        await editor.decor.first().click()
        // Открываем меню смены шрифта
        const fontBtn = page.locator('[class="toolbar-center-container"] [class="selectLabel_oRghk"]')
        await fontBtn.waitFor()
        await fontBtn.click()
        // Вводим поисковый запрос в инпут поиска по шрифтам
        const fontInput = page.locator('[class="v-text-field__slot"]:has(label:has-text("Поиск шрифта")) input[type="text"]')
        await fontInput.waitFor()
        await fontInput.fill('vin')
        // Проверяем, что результат поиска корректный
        const fonts = page.locator('[class="font-container"] [class="font-item"]')
        await expect(fonts).toHaveCount(4)
        for(let i = 0; i < 3; i++) {            
            await expect(fonts.nth(i)).toHaveAttribute('style', /vin/i)
        }
        
        await page.pause()
    })

    test('Эдитор. Поиск по Фото', async ({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        // Переход в раздел Медиа
        await page.getByText('Медиа').click()
        // Ождиание подгрузки фото в левом меню
        const folderHeader = page.locator('.title_xLixx:has-text("Недавно использованные")')
        await folderHeader.waitFor({timeout: 25000})
        const photoList = page.locator('.content_iAKDM [id="item_ELEMENT-0"]:has([style*="decors-types/unsplash/"])')
        await photoList.nth(0).waitFor({timeout: 25000})   
        // Поиск по фото
        const photoInput = page.getByPlaceholder('Поиск фотографий')
        await photoInput.waitFor()
        await photoInput.fill('мама')
        await page.keyboard.press('Enter')
        // Проверка, что появились результаты поиска
        await page.locator('.title_xLixx').first().waitFor({state: "hidden"})
        const photoSearch = page.locator('[class="preview_AWmZ1"] .v-responsive__content')
        await photoSearch.first().waitFor()
        const photoCount: number = await photoSearch.count()        
        // Найденных элементов больше 0
        expect(photoCount).toBeGreaterThan(0)        
        
        await page.pause()
    })

    test('Эдитор. Поиск по Видео', async ({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        await page.locator('[id="decorsDrawer"]').locator('text="Медиа"').click()
        await page.locator('[class="tabs-wrapper"] button:has-text("Видео")').click()        
        // Ождиание подгрузки видео в левом меню
        const folderHeader = page.locator('[class="title_xLixx"]').first().getByText('Природа')
        await folderHeader.waitFor()
        const pexelList = page.locator('.category_Wh3UH .v-responsive__content')        
        await pexelList.nth(0).waitFor()   
        // Поиск по видео
        const pexelInput = page.getByPlaceholder('Поиск видео')
        await pexelInput.waitFor()
        await pexelInput.fill('мама')
        await page.keyboard.press('Enter')
        // Проверка, что появились результаты поиска
        await page.locator('.title_xLixx').first().waitFor({state: "hidden"})
        const pexelSearch = page.locator('[class="preview_AWmZ1"] .v-responsive__content')
        await pexelSearch.first().waitFor()
        const pexelCount: number = await pexelSearch.count()        
        // Найденных элементов больше 0
        expect(pexelCount).toBeGreaterThan(0)        
        
        await page.pause()
    })

    test('Эдитор. Поиск по Аудио', async ({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        await page.locator('[id="decorsDrawer"]').locator('text="Медиа"').click()
        await page.locator('[class="tabs-wrapper"] button:has-text("Аудио")').click()        
        // Ождиание подгрузки аудио в левом меню
        const folderHeader = page.locator('[class="list_on0km"]').getByText('Природа')
        await folderHeader.waitFor()
        const audioCover = page.locator('[class="list_on0km"] img[src*="/cover_preview"]')        
        await audioCover.first().waitFor()   
        // Поиск по аудио
        const audioInput = page.getByPlaceholder('Поиск аудио')
        await audioInput.waitFor()
        await audioInput.fill('магия')
        await page.keyboard.press('Enter')
        // Проверка, что появились результаты поиска
        await page.locator('.title_xLixx').first().waitFor({state: "hidden"})        
        const audioSearch = page.locator('[class="audioList_Uw3TR"] .album-cover:has(img[src*="/cover_preview"])')
        await audioSearch.first().waitFor()
        const audioCount: number = await audioSearch.count()        
        // Найденных элементов больше 0
        expect(audioCount).toBeGreaterThan(0)        
        
        await page.pause()
    })

    test('Эдитор. Поиск по Элементам', async ({page})=>{
        const editor = new Editor(page)
        // Переход в дизайн
        await page.goto('https://flyvi.dev/app/designs/085a218b-8329-4fb6-ba02-3c0f7774819c')
        await editor.changesSavedBtn.waitFor()
        await page.locator('[id="decorsDrawer"]').locator('text="Элементы"').click()               
        // Ождиание подгрузки элементов в левом меню
        const folderHeader = page.locator('[class="category_Wh3UH"]').getByText('Фигуры и линии')
        await folderHeader.waitFor()        
        const figureCover = page.locator('[class="category_Wh3UH"]').first().locator('[class="preview_GXe+p"]')        
        await figureCover.first().waitFor()         
        // Поиск по элементам
        const elementInput = page.getByPlaceholder('Поиск медиа')
        await elementInput.waitFor()
        await elementInput.fill('квадрат')        
        // Проверка, что появились результаты поиска
        await folderHeader.waitFor({state: "hidden"}) 
        // Проверка найденных GIF 
        const gifFolder = page.locator('[class="category_Wh3UH"]:has-text("Гифки")')
        await gifFolder.waitFor()
        const gif = gifFolder.locator('.v-responsive__content')
        for (let i = 0; i < 3; i++){
            await expect(gif.nth(i)).toBeVisible()
        }        
        // Проверка найденных Элементов 
        const elementsFolder = page.locator('[class="category_Wh3UH"]:has-text("Элементы")')
        await elementsFolder.waitFor()
        const elements = elementsFolder.locator('.v-responsive__content')
        for (let i = 0; i < 1; i++){
            await expect(elements.nth(i)).toBeVisible()
        }
        // Проверка найденных Иконок 
        const iconsFolder = page.locator('[class="category_Wh3UH"]:has-text("Иконки")')
        await iconsFolder.waitFor()
        const icons = iconsFolder.locator('.v-responsive__content')
        for (let i = 0; i < 3; i++){
            await expect(icons.nth(i)).toBeVisible()
        }
        // Проверка найденных Иллюстраций 
        const vectorsFolder = page.locator('[class="category_Wh3UH"]:has-text("Иллюстрации")')
        await vectorsFolder.waitFor()
        const vectors = vectorsFolder.locator('.v-responsive__content')
        for (let i = 0; i < 3; i++){
            await expect(vectors.nth(i)).toBeVisible()
        }             
        
        await page.pause()
    })

    test('Дашборд. Поиск по дизайнам', async ({page}) => {
        const dashboard = new Dashboard(page)
        // Переход на страницу дизайнов
        await page.goto('https://flyvi.dev/app/designs')
        await dashboard.createDesignBtn.waitFor({timeout: 15000})
        // Проверяем, что дизайны загрузились
        const design = page.locator('.v-responsive__content [style*=".jpg"]')
        await expect(async()=>{
            const designCount = await design.count()
            expect(designCount).toBeGreaterThan(1)
        }).toPass({timeout: 10000})
        await dashboard.designSearchInput.fill('искомый ')
        await expect(async()=>{
            const designCount = await design.count()
            expect(designCount).toBeGreaterThan(1)
        }).toPass({timeout: 10000})
        // Вводим запрос в поиск по дизайнам
        await dashboard.designSearchInput.fill('искомый ')             
        await page.keyboard.press('Enter')
        // Проверяем количество найденных дизайнов и их названия
        const designTitle = page.locator('[class="card-title cardTitle_tvse0"]') 
        await expect(designTitle).toHaveCount(3)
        for(let i = 0; i < 3; i++) {
            await expect(designTitle.nth(i)).toContainText('Искомый')
        }

        await page.pause()
    })
})

test.describe('Тесты ИИ-мастерской для ПРО тарифа', ()=>{
    test.beforeEach(async({page})=>{
        page.setViewportSize({"width": 1600, "height": 900})
    })
    test.use({ storageState: 'auth/authTest.json'})         // <<<ФАЙЛ С СОХРАНЁННОЙ СЕССИЕЙ PRO>>>

    test('ИИ-мастерская. Генерация ФОТО', async({page})=>{
        const editor = new Editor(page)
        const workshop = new AiWorkshop(page)
        let oldCount: number, newCount: number
        // Переход в генератор изображений
        await page.goto('https://flyvi.dev/app/image-generator')        
        await workshop.tokenCount.waitFor()
        // Проверяем количтество токенов
        const tk = page.locator('.header .span-text >> text=Токены')        
        const text: string = await tk.innerText()
        expect(text.trim()).toEqual('Токены')
        await expect(async ()=>{
            const tokenText: string = await workshop.tokenCount.innerText()
            oldCount = Number(tokenText)
            expect(oldCount, '<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>').toBeGreaterThan(0)
        }).toPass({timeout:10000})    
        // Вводим промпт
        await workshop.imgPrompt.fill('картонный индеец')
        const styleBtn = page.locator('.ai-generator__main >> text="Без стиля"')
        await styleBtn.click()
        const cinemaStyle = page.locator('.dropdown-item:has-text("Кинематографический")')
        await cinemaStyle.click()
        const [text2img] = await Promise.all([
            page.waitForResponse('**/api/ai/image-generation', {timeout:25000}),
            workshop.imgGenerateBtn.click()
        ])        
        const newImgs = page.locator('.ai-generator__history div[id*="section"]').nth(0).locator('img[src*="flyvi.io/ai-history"]')
        await expect(async ()=>{            
        newImgs.evaluateAll(imgs =>
                imgs.every(img => img instanceof HTMLImageElement ? img.naturalHeight > 0 : true))
        }).toPass()  
        // Проверяем, что в ответе пришёл промпт
        const json = await text2img.json()        
        expect(json.data.prompt_ru).toEqual('картонный индеец')
        await expect(async ()=>{            
        newImgs.evaluateAll(imgs =>
                imgs.every(img => img instanceof HTMLImageElement ? img.naturalHeight > 0 : true)
            )
        }).toPass()
        // await newImgs.highlight()
        await expect(async ()=>{
            const tokenText: string = await workshop.tokenCount.innerText()
            newCount = Number(tokenText)
            expect(oldCount, '<<<ТОКЕНЫ НЕ ПОТРАТИЛИСЬ>>>').toEqual(newCount+1)
        }).toPass({timeout:10000})  

        await page.pause()
    })

    test('ИИ-мастерская. Создание дизайна из сгененрированного фото. История генерации. Попап', async ({page, context})=>{
        const editor = new Editor(page)
        const workshop = new AiWorkshop(page)
        // Переход в ИИ-мастерскую
        await page.goto('https://flyvi.dev/app/image-generator')
        await workshop.tokenCount.waitFor()
        // Выбираем первую сгенерированную картинку и кликаем по ней
        const imgHistory = page.locator('img[src*="/ai-history/"]').nth(0)
        await imgHistory.waitFor()
        const imgLink: string | null = await imgHistory.evaluate(img => img.getAttribute('src'))
        await imgHistory.click()
        // Проверяем, что ссылка на фото в истории и в открывшемся попапе одинаковые
        const imgPreview = page.locator('.dialog-wrapper img[src*="/ai-history/"]')
        const imgPreviewLink: string | null = await imgPreview.evaluate(img => img.getAttribute('src'))
        await expect(imgPreviewLink).toEqual(imgLink)
        // Кликаем по кнопке "Использовать в дизайне"
        const createDesignFromBtn = page.locator('.dialog-wrapper button >> text=Использовать в дизайне')
        const [newTab] = await Promise.all([
            context.waitForEvent('page', {timeout: 25000}),
            createDesignFromBtn.click() // Клик по кнопке
        ])
        // Ждём перехода на другую вкалдку и проверяем, что есть фото на холсте
        await newTab.waitForURL('**/designs/*', {timeout:25000})
        const downloadBtn = newTab.locator('.header button >> text=Скачать')
        await downloadBtn.waitFor()
        const canvasImg = newTab.locator('.story-box-inner__wrapper img')  
        await canvasImg.waitFor()               

        await page.pause()
    })

    test('🔥 🔥 🔥 ИИ-мастерская. Загрузка своего фото в ии-редактор', async({page})=>{
        const wh = new AiWorkshop(page)        
        // Переход в ИИ-редактор
        await page.goto('https://flyvi.dev/app/image-editor')
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Проверяем, что фото появилось в редакторе
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()

        await page.pause()
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Удаление фона', async({page})=>{
        const workshop = new AiWorkshop(page)
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])        
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            await uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByText('Удалить фон').click()
        ])
        // Проверяем, что токены потратились
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 15000})

        await page.pause()
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Удаление водяного знака', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])        
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            await uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByText('Удалить водяной знак').click()
        ])        
        // Проверяем, что токены потратились
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Колоризация', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])        
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            await uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByText('Колоризация').click()
        ])
        // Проверяем, что токены потратились
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Переключаем переключатель ДО/ПОСЛЕ
        const toggle = page.locator('[class="custom-switch"]')
        await toggle.isVisible({timeout: 25000})
        await toggle.click()
        // Ждём, пока не поменяется картинка картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 15000})

        await page.pause()
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Улучшить качество', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByText('Улучшить качество').click()
        ])
        // Проверяем, что токены потратились
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Переключаем переключатель ДО/ПОСЛЕ
        const toggle = page.locator('[class="custom-switch"]')
        await toggle.isVisible({timeout: 25000})
        await toggle.click()
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 15000})

        await page.pause()
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Изменить изображение', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])         
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Изменить изображение').click()
        await page.locator('.ai-editor_menu.custom__menu textarea').fill('Добавь солнечные очки')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Изменить изображение"}).click()
        ])
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Изменить изображение PRO', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])         
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Изменить изображение').click()
        // Включить режим ПРО
        await page.locator('[class="custom-switch"]').click()
        // Ввод промпта
        await page.locator('.ai-editor_menu.custom__menu textarea').fill('Добавь солнечные очки')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Изменить изображение"}).click()
        ])
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Nano Banana PRO', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Nano Banana').click()
        // Включить режим ПРО
        await page.locator('[class="custom-switch"]').click()
        // Выбираем формат фото
        await page.locator('.dropdown-toggle').first().click()
        await page.locator('.dropdown-item:has-text("21:9")').click()
        // Ввод промпта
        await page.locator('.ai-editor_menu.custom__menu textarea').fill('Добавь солнечные очки')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Изменить изображение"}).click()
        ])
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-2)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Nano Banana', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Nano Banana').click()
        // Вводим промпт
        await page.locator('.ai-editor_menu.custom__menu textarea').fill('Добавь солнечные очки')
        // Выбираем формат фото
        await page.locator('.dropdown-toggle').click()
        await page.locator('.dropdown-item:has-text("21:9")').click()
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Изменить изображение"}).click()
        ])
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Дорисовать изображение', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Дорисовать изображение').click()
        //
        await page.locator('.ai-editor_menu__format').nth(2).click()        
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Дорисовать изображение"}).click()
        ])
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Заменить фон', async({page})=>{
        const workshop = new AiWorkshop(page)
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Заменить фон').click()
        // Вводим промпт
        await page.getByPlaceholder('Введите текст запроса').fill('Пляж')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Заменить фон"}).click()
        ])
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Заменить объект', async({page})=>{
        const workshop = new AiWorkshop(page)
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверяем балан стокенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')        
        ])
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Заменить объект').click()
        // Проверяем, что фото загрузилось на холсте
        await page.locator('img[src*="flyvi.dev/tmp/"]').waitFor()     
        // Рисуем маску
        const canvas = page.locator('canvas')
        const boundingBox = await canvas.boundingBox()
        if (boundingBox) {
            const startX = boundingBox.x + 50; 
        const startY = boundingBox.y + 50; 
        const endX = boundingBox.x + 500; 
        const endY = boundingBox.y + 500;
        await page.mouse.move(startX, startY);  // Перемещаем курсор в начальную точку
        await page.mouse.down();                // Нажимаем кнопку мыши
        await page.mouse.move(endX, endY);      // Перемещаем курсор в конечную точку
        await page.mouse.up();                  // Отпускаем кнопку мыши 
        }             
        // Вводим промпт
        await page.getByPlaceholder('Введите текст запроса').fill('молния синяя')
        // Меняем размер кисти
        await page.locator('[class="v-input__append-outer"] input').fill('40')
        // Вводим промпт еще раз
        await page.getByPlaceholder('Введите текст запроса').fill('молния')
        // Вызов попапа оплаты
        await page.locator('[class="tokens-count_container_addicon"]').click()
        await page.locator('[class="close-icon"]').click()
        // Применяем редактирование
        const [newToken1] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Заменить объект"}).click()          
        ])
        if (await page.getByRole('button', {name: "Хорошо, понятно"}).isVisible()) {
            await page.getByRole('button', {name: "Хорошо, понятно"}).click()
            const [newToken2] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Заменить объект"}).click()          
            ])
            expect(newToken2, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        }
        // Проверяем потраченные токены
        expect(newToken1, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Удалить объект', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])        
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Удалить объект').click()
        // Проверяем, что фото загрузилось на холсте
        await page.locator('img[src*="flyvi.dev/tmp/"]').waitFor()     
        // Рисуем маску
        const canvas = page.locator('canvas')
        const boundingBox = await canvas.boundingBox()
        if (boundingBox) {
            const startX = boundingBox.x + 50; 
            const startY = boundingBox.y + 50; 
            const endX = boundingBox.x + 500; 
            const endY = boundingBox.y + 500;
            await page.mouse.move(startX, startY);  // Перемещаем курсор в начальную точку
            await page.mouse.down();                // Нажимаем кнопку мыши
            await page.mouse.move(endX, endY);      // Перемещаем курсор в конечную точку
            await page.mouse.up();                  // Отпускаем кнопку мыши   
        }             
        // Меняем размер кисти
        await page.locator('[class="v-input__append-outer"] input').fill('40')
        // Вызов попапа оплаты
        await page.locator('[class="tokens-count_container_addicon"]').click()
        await page.locator('[class="close-icon"]').click()
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Удалить объект"}).click()          
        ])
        // Проверяем потраченные токены
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Заменить лицо', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])       
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Заменить лицо').click()
        const [uploadFace] = await Promise.all([
            page.waitForEvent('filechooser'),
            page.locator('[class="upload_img"]:has(span:has-text("Загрузить изображение")) label').click()
        ])
        await uploadFace.setFiles('tests/resources/test3.png')
        // Проверяем, что загрузилось фото на замену
        await page.locator('[class="ai-editor_menu__slider"] img[src*="flyvi.dev/tmp/"]').waitFor()      
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByRole('button', {name: "Заменить лицо"}).click()          
        ])
        // Проверяем потраченные токены
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Стилизация', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])         
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Переходим в меню инструмента
        await page.getByText('Стилизация').click()              
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.locator('[class="card__block"]:has-text("Аниме-пиксель-арт")').click()          
        ])
        // Проверяем потраченные токены
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 20000})

        await page.pause()        
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Авторетушь', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])    
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Применяем редактирование
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByText('Авторетушь').click()
        ])
        // Проверяем, что токены потратились
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-1)
        // Переключаем переключатель ДО/ПОСЛЕ
        const toggle = page.locator('[class="custom-switch"]')
        await toggle.isVisible({timeout: 25000})
        await toggle.click()
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 15000})

        await page.pause()
    })

    test('🔥 🔥 🔥 ИИ-МАСТЕРСКАЯ. Нейрофотосессия', async({page})=>{
        const workshop = new AiWorkshop(page)        
        let oldImg: string | null, newImg: string | null
        // Переход в ИИ-редактор и проверка баланса токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/image-editor')
        ])    
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Загружаем своё фото в ии-редактор
        const uploadBtn = page.locator('[class="upload_img"] span:has(span:has-text("Загрузить изображение"))')
        const [aploadImg] = await Promise.all([
            page.waitForEvent('filechooser'),
            uploadBtn.click()
        ])
        await aploadImg.setFiles('tests/resources/test1.jpg')
        // Сохраняем ссылку на первую картинку
        const uploadedImg = page.locator('[class="zoom-container"] img[src*="/tmp/"]')
        await uploadedImg.waitFor()
        oldImg = await uploadedImg.getAttribute('src')
        // Применяем редактирование
        await page.getByText('Нейрофотосессия').click()
        const [newToken] = await Promise.all([
            workshop.getTokenCount(),
            page.locator('.ai-editor_menu__slider img').first().click()
        ])
        // Проверяем, что токены потратились
        expect(newToken, '<<<Токены не потратились!!!>>>').toEqual(oldToken-2)
        // Ждём, пока не поменяется картинка
        await expect(async()=>{
            newImg = await uploadedImg.getAttribute('src')
            expect(newImg).not.toEqual(oldImg)
        }).toPass({timeout: 15000})

        await page.pause()
    })

    test("Генерация Элементов", async ({page})=>{
        const workshop = new AiWorkshop(page)
        const editor = new Editor(page)
        // Переход в генератор Элементов
        await page.goto('https://flyvi.dev/app/designs/117333c7-8445-472c-9daa-c5a34d1df3d3')
        await editor.changesSavedBtn.waitFor()
        // Проверяем баланс токенов
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.getByText('ИИ-мастерская').click()
        ])
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        await page.getByText('Генератор элементов').click()
        // Вводим промпт
        await page.getByPlaceholder('Опишите пожелания, цвета и другие детали.').fill('Эмблема Porsche')
        // Выполняем генерацию
        const [newToken, generator] = await Promise.all([
            workshop.getTokenCount(),
            page.waitForResponse('**/api/ai/vector-generation?provider*', {timeout: 30000}),
            page.getByRole('button', {name: "Cгенерировать"}).click()
        ])
        // Проверяем, что токены потратились и что АПИ вернул статус 200
        expect(oldToken, '<<<ТОКЕНЫ НЕ ПОТРАТИЛИСЬ>>>').toEqual(newToken+2)
        expect(generator.status()).toEqual(200)        

        await page.pause() 
    })

    test("✅ ✅ ✅ Генерация ВИДЕО стандартная(7 провайдер)", async({page})=>{
        const workshop = new AiWorkshop(page)        
        // Переход в видео-генератор и проверка баланса
        const [oldCount] = await Promise.all([            
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/video-generator')
        ])
        // Проверяем баланс токенов
        expect(oldCount, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(8)
        // Выбираем размер генерируемого видео
        await page.locator('.dropdown-toggle:has-text("768p")').click()
        await page.locator('.dropdown-item:has-text("480p")').click()
        // Вводим промпт и генерируем
        await page.getByRole('textbox', { name: 'Опишите, что хотите создать' }).click()
        await page.getByRole('textbox', { name: 'Опишите, что хотите создать' }).fill('Ядерный пылесос')
        const [response, newCount] = await Promise.all([            
            page.waitForResponse('**/api/ai/video-generation', {timeout: 30000}),
            workshop.getTokenCount(),
            page.getByRole('button', { name: 'Cгенерировать' }).click()
        ])
        // Проверяем потраченные токены и статус ответа АПИ генерации
         expect(response, "<<<СТАТУС НЕ 200>>>")
         expect(newCount, "<<<ТОКЕНЫ НЕ ПОТРАТИЛИСЬ>>>").toEqual(oldCount - 8)        

        await page.pause() 
    })

    test("✅ ✅ ✅ Генерация ВИДЕО ПРО(8 провайдер)", async({page})=>{
        const workshop = new AiWorkshop(page)        
        // Переход в видео-генератор и проверка баланса
        const [oldCount] = await Promise.all([            
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/video-generator')
        ])
        // Проверяем баланс токенов
        expect(oldCount, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(12)
        // Переключаемся на режим ПРО
        await page.locator('.d-flex:has-text("Pro") .custom-switch').click()
        // Выбираем размер генерируемого видео
        await page.locator('.dropdown-toggle:has-text("768p")').click()
        await page.locator('.dropdown-item:has-text("480p")').click()
        // Вводим промпт и генерируем
        await page.getByRole('textbox', { name: 'Опишите, что хотите создать' }).click()
        await page.getByRole('textbox', { name: 'Опишите, что хотите создать' }).fill('Ядерный тостер')
        const [response, newCount] = await Promise.all([            
            page.waitForResponse('**/api/ai/video-generation', {timeout: 40000}),
            workshop.getTokenCount(),
            page.getByRole('button', { name: 'Cгенерировать' }).click()
        ])
        // Проверяем потраченные токены и статус ответа АПИ генерации
         expect(response, "<<<СТАТУС НЕ 200>>>")
         expect(newCount, "<<<ТОКЕНЫ НЕ ПОТРАТИЛИСЬ>>>").toEqual(oldCount - 12)        

        await page.pause() 
    })

    test("✅ ✅ ✅ Генератор ВИДЕО. История генераций. Скачать видео", async({page})=>{
        const workshop = new AiWorkshop(page)
        // Переход в видео-генератор
        await page.goto('https://flyvi.dev/app/video-generator')
        const downloadBtn = page.locator('.content button').nth(4)
        await downloadBtn.waitFor()
        // Клик по кнопке скачивания
        const [downloadFile] = await Promise.all([
            page.waitForEvent('download'),
            downloadBtn.click()
        ])
        // Проверяем расширение скаченного файла
        await expect(downloadFile.suggestedFilename()).toContain('.mp4')
        // await downloadFile.saveAs('tests/resources/popug.mp4')

        await page.pause() 
    })

    test("✅ ✅ ✅ Генератор ВИДЕО. Галерея. Скачать видео", async({page})=>{
        const workshop = new AiWorkshop(page)
        // Переход в видео-генератор
        await page.goto('https://flyvi.dev/app/video-generator')
        // Переходим в Галерею
        await page.getByRole('button', {name: 'Галерея'}).click()
        // Клик по кнопке скачивания        
        const downloadBtn = page.locator('.blocks button').nth(3)
        await downloadBtn.waitFor()
        const [downloadFile] = await Promise.all([
            page.waitForEvent('download'),
            downloadBtn.click()
        ])
        // Проверяем расширение скаченного файла
        await expect(downloadFile.suggestedFilename()).toContain('.mp4')
        // await downloadFile.saveAs('tests/resources/popug.mp4')

        await page.pause() 
    })

    test("✅ ✅ ✅ Генератор ВИДЕО. История генераций. Создать дизайн из видео", async({page, context})=>{
        const workshop = new AiWorkshop(page)
        const editor = new Editor(page)
        // Переход в видео-генератор
        await page.goto('https://flyvi.dev/app/video-generator')     
        const createBtn = page.locator('.buttons').first().locator('button:has([d="M16 18L22 18M22 18L19 21M22 18L19 15"])')
        await createBtn.waitFor()
        // Проверяем, что список видео загрузился
        await page.locator('.content .container').first().locator('video').waitFor()
        await createBtn.hover()
        // Клик по кнопке создания дизайна
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            createBtn.click()
        ])
        // Проверяем, что создался дизайн
        await newTab.locator('header button >> text=Изменения сохранены').waitFor({timeout: 20000})
        await newTab.locator('.story-box-inner__wrapper video').waitFor()             

        await page.pause() 
    })

    test("✅ ✅ ✅ Генератор ВИДЕО. Галерея. Создать дизайн из видео", async({page, context})=>{
        const workshop = new AiWorkshop(page)
        const editor = new Editor(page)
        // Переход в видео-генератор
        await page.goto('https://flyvi.dev/app/video-generator')
        // Переходим в Галерею
        await page.locator('.header').getByRole('button', {name: 'Галерея'}).click()
        await expect(page.locator('.header h2')).toContainText('Галерея')
        // Ждём загрузку списка видео в Галерее
        await page.locator('.content video').first().waitFor({timeout: 20000})
        // Клик по кнопке создания дизайна        
        const createBtn = page.locator('.buttons').first().locator('button:has([d="M16 18L22 18M22 18L19 21M22 18L19 15"])')
        await createBtn.waitFor()
        await createBtn.hover()
        await createBtn.highlight()
        // await page.pause()
        const [newTab] = await Promise.all([
            context.waitForEvent('page'),
            createBtn.click()
        ])
        // Проверяем, что создался дизайн
        await newTab.locator('header button >> text=Изменения сохранены').waitFor({timeout: 20000})
        await newTab.locator('.story-box-inner__wrapper video').waitFor()      

        await page.pause() 
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Генерация презы', async({page}) => {
        const workshop = new AiWorkshop(page)               
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])            
        // Проверяем баланс токенов        
        expect(oldToken, "<<<НЕДОСТАТОЧНО ТОКЕНОВ>>>").toBeGreaterThan(0)
        // Вводим данные для генерации
        const prompt1 = 'Обязательное переселение на Марс к 2030 году'
        const prompt2 = 'Нужна яркая презентация с фотографиями и текстами с футуристическими цветами'
        const textArea = page.getByPlaceholder('Введите текст запроса')
        await textArea.nth(0).fill(prompt1)
        await textArea.nth(1).fill(prompt2)        
        // Применяем редактирование и проверяем, что приходит АПИ     
        const [resp] = await Promise.all([
            page.waitForResponse('**/api/ai/presentation-generation'),
            page.getByRole('button', {name: "Cгенерировать"}).click()
        ])
        // Запилить проверку ответа АПИ
        // Проверка, что появился прогресс-бар
        const progressBar = page.locator('[class="loader-bar__loaded"]')
        await progressBar.waitFor({timeout: 15000})
        // Проверяем, что токены потратились
        // const newToken = await workshop.getTokenCount()
        // expect(newToken[0], '<<<Токены не потратились!!!>>>').toEqual(oldToken-5)        

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Скачивание презы через историю генерации PDF', async({page}) => {
        const workshop = new AiWorkshop(page)               
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])          
        // Клик по кнопке скачивания презы
        page.locator('[class="blocks presentations-grid"] button').nth(3).click()
        // Выбираем формат для скачивания
        await page.getByRole('button', {name: "Скачать в PDF"}).click()
        // Отображение прогресс-бара скачивания
        page.locator('.loader').waitFor()
        const download = await page.waitForEvent('download', {timeout: 35000})
        expect(download.suggestedFilename()).toContain('.pdf')        

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Скачивание презы через историю генерации PPTX', async({page}) => {
        const workshop = new AiWorkshop(page)               
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])          
        // Клик по кнопке скачивания презы
        page.locator('[class="blocks presentations-grid"] button').nth(3).click()
        // Выбираем формат для скачивания
        await page.getByRole('button', {name: "Скачать в PPTX"}).click()
        // Отображение прогресс-бара скачивания
        page.locator('.loader').waitFor()
        const download = await page.waitForEvent('download', {timeout: 35000})
        expect(download.suggestedFilename()).toContain('.pptx')        

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Скачивание презы через попап PDF', async({page}) => {        
        const workshop = new AiWorkshop(page)               
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])
        // Вызываем попап презы
        await page.locator('[class="preview"]').first().click()
        // Клик по кнопке скачивания презы
        await page.locator('.dialog-wrapper button.helper-btn').click()
        // Выбираем формат для скачивания
        await page.getByRole('button', {name: "Скачать в PDF"}).click()
        // Отображение прогресс-бара скачивания
        page.locator('.loader').waitFor()
        const download = await page.waitForEvent('download', {timeout: 35000})
        expect(download.suggestedFilename()).toContain('.pdf')        

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Скачивание презы через попап PPTX', async({page}) => {        
        const workshop = new AiWorkshop(page)               
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])
        // Вызываем попап презы
        await page.locator('[class="preview"]').first().click()
        // Клик по кнопке скачивания презы
        await page.locator('.dialog-wrapper button.helper-btn').click()
        // Выбираем формат для скачивания
        await page.getByRole('button', {name: "Скачать в PPTX"}).click()
        // Отображение прогресс-бара скачивания
        page.locator('.loader').waitFor()
        const download = await page.waitForEvent('download', {timeout: 35000})
        expect(download.suggestedFilename()).toContain('.pptx')        

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Скачивание презы через полноэкранный попап PDF', async({page}) => {        
        const workshop = new AiWorkshop(page)               
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])          
        // Открываем полноэкранный просмотр презы
        await page.locator('[class="preview"]').first().hover()
        await page.locator('.wrapper').nth(1).locator('button').first().click()        
        // Клик по кнопке скачивания презы
        page.locator('.slides-dialog__actions button').first().click()
        // Выбираем формат для скачивания
        await page.getByRole('button', {name: "Скачать в PDF"}).click()
        // Отображение прогресс-бара скачивания
        page.locator('.loader').waitFor()
        const download = await page.waitForEvent('download', {timeout: 35000})
        expect(download.suggestedFilename()).toContain('.pdf')        

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Скачивание презы через полноэкранный попап PPTX', async({page}) => {        
        const workshop = new AiWorkshop(page)               
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])          
        // Открываем полноэкранный просмотр презы
        await page.locator('[class="preview"]').first().hover()
        await page.locator('.wrapper').nth(1).locator('button').first().click()        
        // Клик по кнопке скачивания презы
        page.locator('.slides-dialog__actions button').first().click()
        // Выбираем формат для скачивания
        await page.getByRole('button', {name: "Скачать в PPTX"}).click()
        // Отображение прогресс-бара скачивания
        page.locator('.loader').waitFor()
        const download = await page.waitForEvent('download', {timeout: 35000})
        expect(download.suggestedFilename()).toContain('.pptx')        

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Ручное редактирование презентации через историю генерации', async({page, context}) => {
        const workshop = new AiWorkshop(page)                   
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])          
        // Клик по кнопке создания дизайна из презы
        await page.locator('[class="blocks presentations-grid"] button').nth(4).click()
        await workshop.presentationEditMenu.getByRole('button', {name: "Вручную"}).click()
        await page.locator('.loader').waitFor()
        // Проверяем, что дизайн создался
        const newTab = await context.waitForEvent('page', {timeout: 30000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor()

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Ручное редактирование презентации через попап презы', async({page, context}) => {
        const workshop = new AiWorkshop(page)                   
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])       
        // Вызываем попап презы
        await page.locator('[class="preview"]').first().click()   
        // Клик по кнопке создания дизайна из презы
        await page.locator('.dialog-wrapper').getByRole('button', {name: "Редактировать"}).click()
        await page.locator('.loader').waitFor()
        // Проверяем, что дизайн создался
        const newTab = await context.waitForEvent('page', {timeout: 30000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor()

        await page.pause()
    })

    test('💾 💾 💾 ИИ-ПРЕЗЕНТАЦИИ. Ручное редактирование презентации через полноэкранный попап', async({page, context}) => {
        const workshop = new AiWorkshop(page)                   
        // Переход в ИИ-генератор презентаций
        const [oldToken] = await Promise.all([
            workshop.getTokenCount(),
            page.goto('https://flyvi.dev/app/presentation-generator') 
        ])       
        // Открываем полноэкранный просмотр презы
        await page.locator('[class="preview"]').first().hover()
        await page.locator('.wrapper').nth(1).locator('button').first().click()        
        // Клик по кнопке скачивания презы
        page.locator('.slides-dialog__actions button').nth(1).click()
        page.locator('.loader').waitFor()
        // Проверяем, что дизайн создался
        const newTab = await context.waitForEvent('page', {timeout: 30000})
        await newTab.getByRole('button', {name: "Скачать"}).waitFor()

        await page.pause()
    })

    
})
})
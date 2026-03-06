import { test, expect } from '@playwright/test';

test.describe('Nano Banana UI - 全量回归测试', () => {
  test.beforeEach(async ({ page }) => {
    // 清除localStorage以确保干净的测试环境
    await page.goto('http://localhost:5173');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. 桌面双栏布局', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: '.sisyphus/evidence/task-12-desktop-responsive.png',
      fullPage: true
    });
  });

  test('2. 移动端单列布局', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: '.sisyphus/evidence/task-12-mobile-responsive.png',
      fullPage: true
    });
  });

  test('3. 配置持久化测试', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');

    // 填写配置
    await page.fill('input[placeholder*="API"]', 'https://test-api.example.com');
    await page.fill('input[type="password"]', 'test-api-key-12345');
    await page.selectOption('select', { index: 0 });

    await page.waitForTimeout(500);

    // 刷新页面
    await page.reload();
    await page.waitForTimeout(1000);

    // 验证配置持久化
    const apiUrl = await page.inputValue('input[placeholder*="API"]');
    const apiKey = await page.inputValue('input[type="password"]');

    expect(apiUrl).toBe('https://test-api.example.com');
    expect(apiKey).toBe('test-api-key-12345');

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-config-persistence.png',
      fullPage: true
    });
  });

  test('4. 缺失输入的Toast提示', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');

    // 不填写任何内容，直接点击生成
    const generateButton = page.getByRole('button', { name: /生成图片/i });
    await generateButton.click();

    // 等待toast出现
    await page.waitForTimeout(500);

    // 验证toast存在
    const toast = page.locator('[role="status"], .toast, [class*="toast"]').first();
    await expect(toast).toBeVisible({ timeout: 2000 });

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-missing-input-toast.png',
      fullPage: true
    });
  });

  test('5. 主题切换 - Light', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');

    // 查找主题切换按钮
    const themeButton = page
      .locator('button[aria-label*="主题"], button[title*="主题"], button:has(svg)')
      .first();

    // 切换到light主题
    await themeButton.click();
    await page.waitForTimeout(300);

    // 可能需要多次点击来切换到light
    const html = page.locator('html');
    let currentTheme = await html.getAttribute('class');

    while (currentTheme && !currentTheme.includes('light')) {
      await themeButton.click();
      await page.waitForTimeout(300);
      currentTheme = await html.getAttribute('class');
    }

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-theme-light.png',
      fullPage: true
    });
  });

  test('6. 主题切换 - Dark', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');

    const themeButton = page
      .locator('button[aria-label*="主题"], button[title*="主题"], button:has(svg)')
      .first();

    // 切换到dark主题
    await themeButton.click();
    await page.waitForTimeout(300);

    const html = page.locator('html');
    let currentTheme = await html.getAttribute('class');

    while (currentTheme && !currentTheme.includes('dark')) {
      await themeButton.click();
      await page.waitForTimeout(300);
      currentTheme = await html.getAttribute('class');
    }

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-theme-dark.png',
      fullPage: true
    });
  });

  test('7. 主题持久化验证', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');

    const themeButton = page
      .locator('button[aria-label*="主题"], button[title*="主题"], button:has(svg)')
      .first();

    // 设置为dark主题
    await themeButton.click();
    await page.waitForTimeout(300);

    const html = page.locator('html');
    let currentTheme = await html.getAttribute('class');

    while (currentTheme && !currentTheme.includes('dark')) {
      await themeButton.click();
      await page.waitForTimeout(300);
      currentTheme = await html.getAttribute('class');
    }

    // 刷新页面
    await page.reload();
    await page.waitForTimeout(1000);

    // 验证主题持久化
    const themeAfterReload = await html.getAttribute('class');
    expect(themeAfterReload).toContain('dark');
  });

  test('8. 控制台错误检查', async ({ page }) => {
    const consoleErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (error) => {
      consoleErrors.push(error.message);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);

    // 交互测试
    await page.fill('input[placeholder*="API"]', 'https://test.com');
    await page.fill('input[type="password"]', 'test-key');
    await page.fill('textarea', '测试提示词');

    await page.waitForTimeout(1000);

    // 验证无控制台错误
    expect(consoleErrors.length).toBe(0);

    // 保存控制台日志
    const fs = require('fs');
    fs.writeFileSync(
      '.sisyphus/evidence/task-12-console-log.txt',
      `控制台错误数量: ${consoleErrors.length}\n` +
        (consoleErrors.length > 0 ? `错误列表:\n${consoleErrors.join('\n')}` : '无错误')
    );
  });
});

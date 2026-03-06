import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Nano Banana UI - 全量回归测试', () => {
  test.beforeEach(async ({ page }) => {
    // 清除localStorage以确保干净的测试环境
    await page.goto('http://localhost:5173');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState('networkidle');
  });

  test('1. 桌面双栏布局', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: '.sisyphus/evidence/task-12-desktop-responsive.png',
      fullPage: true
    });
  });

  test('2. 移动端单列布局', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: '.sisyphus/evidence/task-12-mobile-responsive.png',
      fullPage: true
    });
  });

  test('3. 配置持久化测试', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // 填写配置 - 使用更精确的选择器
    const apiUrlInput = page.locator('input[type="text"]').first();
    const apiKeyInput = page.locator('input[type="password"]');
    const modelSelect = page.locator('select').first();

    await apiUrlInput.fill('https://test-api.example.com');
    await apiKeyInput.fill('test-api-key-12345');
    await modelSelect.selectOption({ index: 0 });

    await page.waitForTimeout(1000);

    // 刷新页面
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // 验证配置持久化
    const apiUrlValue = await apiUrlInput.inputValue();
    const apiKeyValue = await apiKeyInput.inputValue();

    expect(apiUrlValue).toBe('https://test-api.example.com');
    expect(apiKeyValue).toBe('test-api-key-12345');

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-config-persistence.png',
      fullPage: true
    });
  });

  test('4. 缺失输入的Toast提示', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // 只填写API Key，不填写提示词
    const apiKeyInput = page.locator('input[type="password"]');
    await apiKeyInput.fill('test-key');
    await page.waitForTimeout(300);

    // 点击生成按钮（现在应该是enabled的）
    const generateButton = page.getByRole('button', { name: /生成/i });
    await generateButton.click();

    // 等待toast出现 - 使用role="status"或"alert"
    await page.waitForTimeout(500);

    // 验证toast存在
    const toast = page.locator('[role="status"], [role="alert"]').first();
    await expect(toast).toBeVisible({ timeout: 3000 });

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-missing-input-toast.png',
      fullPage: true
    });
  });

  test('5. 主题切换 - Light', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // 在桌面端，主题选择器在右上角，使用所有select中的最后一个（桌面端的）
    const allSelects = page.locator('select');
    const count = await allSelects.count();
    const themeSelect = allSelects.nth(count - 1); // 最后一个select是桌面端的主题选择器

    // 切换到light主题
    await themeSelect.selectOption('light');
    await page.waitForTimeout(500);

    // 验证主题已应用
    const html = page.locator('html');
    const htmlClass = await html.getAttribute('class');
    expect(htmlClass).toContain('light');

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-theme-light.png',
      fullPage: true
    });
  });

  test('6. 主题切换 - Dark', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    const allSelects = page.locator('select');
    const count = await allSelects.count();
    const themeSelect = allSelects.nth(count - 1);

    // 切换到dark主题
    await themeSelect.selectOption('dark');
    await page.waitForTimeout(500);

    // 验证主题已应用
    const html = page.locator('html');
    const htmlClass = await html.getAttribute('class');
    expect(htmlClass).toContain('dark');

    await page.screenshot({
      path: '.sisyphus/evidence/task-12-theme-dark.png',
      fullPage: true
    });
  });

  test('7. 主题持久化验证', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    const allSelects = page.locator('select');
    const count = await allSelects.count();
    const themeSelect = allSelects.nth(count - 1);

    // 设置为dark主题
    await themeSelect.selectOption('dark');
    await page.waitForTimeout(500);

    // 刷新页面
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // 验证主题持久化
    const html = page.locator('html');
    const htmlClass = await html.getAttribute('class');
    expect(htmlClass).toContain('dark');
  });

  test('8. 控制台错误检查', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (error) => {
      pageErrors.push(error.message);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // 交互测试
    const apiUrlInput = page.locator('input[type="text"]').first();
    const apiKeyInput = page.locator('input[type="password"]');
    const promptTextarea = page.locator('textarea');

    await apiUrlInput.fill('https://test.com');
    await apiKeyInput.fill('test-key');
    await promptTextarea.fill('测试提示词');

    await page.waitForTimeout(1000);

    // 验证无控制台错误
    expect(consoleErrors.length).toBe(0);
    expect(pageErrors.length).toBe(0);

    // 保存控制台日志
    const evidenceDir = '.sisyphus/evidence';
    if (!fs.existsSync(evidenceDir)) {
      fs.mkdirSync(evidenceDir, { recursive: true });
    }

    fs.writeFileSync(
      path.join(evidenceDir, 'task-12-console-log.txt'),
      `控制台错误数量: ${consoleErrors.length}\n` +
        `页面错误数量: ${pageErrors.length}\n\n` +
        (consoleErrors.length > 0
          ? `控制台错误:\n${consoleErrors.join('\n')}\n\n`
          : '无控制台错误\n\n') +
        (pageErrors.length > 0 ? `页面错误:\n${pageErrors.join('\n')}` : '无页面错误')
    );
  });

  test('9. 响应式布局对比', async ({ page }) => {
    // 桌面布局
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // 填充一些内容以便更好地展示布局
    const apiUrlInput = page.locator('input[type="text"]').first();
    const apiKeyInput = page.locator('input[type="password"]');
    const promptTextarea = page.locator('textarea');

    await apiUrlInput.fill('https://generativelanguage.googleapis.com/v1beta');
    await apiKeyInput.fill('test-key-example');
    await promptTextarea.fill('一只可爱的猫咪在花园里玩耍');

    await page.waitForTimeout(500);
    await page.screenshot({
      path: '.sisyphus/evidence/task-12-desktop-layout-filled.png',
      fullPage: true
    });

    // 移动端布局
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: '.sisyphus/evidence/task-12-mobile-layout-filled.png',
      fullPage: true
    });
  });
});

import { test, expect } from '@playwright/test';

test('桌面双栏布局', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('http://localhost:5173');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '.sisyphus/evidence/task-9-desktop-layout.png', fullPage: true });
});

test('移动端单列布局', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:5173');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '.sisyphus/evidence/task-9-mobile-layout.png', fullPage: true });
});

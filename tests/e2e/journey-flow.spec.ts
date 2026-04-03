import { expect, test } from "@playwright/test";

test("departure journey continues on kiosk via handoff token", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel(/항공편 번호/i).fill("KE721");
  await page.getByRole("button", { name: "여정 만들기" }).click();

  await expect(page.getByRole("heading", { name: "체크인장 이동" })).toBeVisible();

  await page.getByRole("button", { name: "안내포인트로 이어받기" }).click();
  await expect(page.getByText(/ICN-/)).toBeVisible();

  await page.getByRole("link", { name: "현장 안내" }).click();

  await expect(page.getByRole("heading", { name: "체크인장 이동" })).toBeVisible();
  await expect(page.getByLabel(/입구 to 체크인/i)).toBeVisible();
});

test("kiosk can prepare a staffed fallback summary", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel(/항공편 번호/i).fill("KE721");
  await page.getByRole("button", { name: "여정 만들기" }).click();
  await page.getByRole("button", { name: "안내포인트로 이어받기" }).click();
  await expect(page.getByText(/ICN-/)).toBeVisible();

  await page.getByRole("link", { name: "현장 안내" }).click();
  await expect(page.getByRole("button", { name: "특수수하물" })).toBeVisible();

  await page.getByRole("button", { name: "특수수하물" }).click();

  await expect(page.getByText("특수수하물 안내데스크")).toBeVisible();
  await expect(
    page.getByText("특수수하물 문의로 현장 직원 연결이 필요합니다.")
  ).toBeVisible();
});

test("arrival-lite shows baggage exit and ground transport cards", async ({ page }) => {
  await page.goto("/arrival");

  await expect(page.getByRole("heading", { name: "수하물 찾기" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "출구 이동" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "지상교통 확인" })).toBeVisible();
});

test("invalid kiosk token shows recovery guidance", async ({ page }) => {
  await page.goto("/kiosk?token=expired");

  await expect(page.getByText("토큰이 유효하지 않거나 만료되었습니다.")).toBeVisible();
  await expect(page.getByText("모바일에서 새 토큰을 발급받아 다시 입력하세요.")).toBeVisible();
});

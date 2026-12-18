import { expect, test } from "@playwright/test";

test("nouveau visiteur : départ à zéro, choix de l'examen, réponse corrigée et enregistrée localement", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /quel examen préparez-vous/ })).toBeVisible();
  await page.getByTestId("pick-NAT").click();
  await expect(page.getByRole("heading", { name: "Naturalisation" })).toBeVisible();
  await page.getByTestId("start-practice").click();
  const choices = page.getByTestId("choice");
  await expect(choices).toHaveCount(4);
  await choices.first().click();
  const status = page.getByRole("status");
  await expect(status).toContainText("Bonne réponse");
  await expect(status).toContainText("Astuce mémoire");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("civique-prepa:v1")!));
  expect(saved.exam).toBe("NAT");
  expect(saved.answers).toHaveLength(1);
  await page.getByTestId("next").click();
  await expect(choices.first()).toBeEnabled();
});

test("examen blanc : 40 questions, chronomètre, reprise après rechargement, verdict", async ({ page }) => {
  await page.goto("/examen");
  await page.getByTestId("pick-CR").click();
  await page.getByTestId("start-exam").click();
  await expect(page.getByTestId("timer")).toContainText(/4[45]:\d\d/);
  await expect(page.getByText("Question 1 / 40")).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.getByTestId("exam-choice").first().click();
    await page.getByTestId("exam-next").click();
  }
  await page.reload();
  await expect(page.getByText(/Navigation \(3\/40/)).toBeVisible();
  await page.getByTestId("exam-finish").click();
  await page.getByTestId("exam-confirm").click();
  await expect(page.getByTestId("exam-verdict")).toHaveText("NON RÉUSSI");
  await expect(page.getByText("Corrections détaillées")).toBeVisible();
});

test("pages SEO : question avec réponse, mention, guide", async ({ page }) => {
  await page.goto("/questions/quelle-est-la-date-de-la-fete-nationale-francaise");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Quelle est la date de la fête nationale française ?");
  await expect(page.getByText("Réponse : Le 14 juillet")).toBeVisible();
  await page.goto("/examen-civique/naturalisation");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("243 questions officielles");
  await page.goto("/examen-civique");
  await expect(page.getByText("Combien de questions comporte l'examen civique ?")).toBeVisible();
});

test("pages légales et effacement de la progression", async ({ page }) => {
  await page.goto("/cookies");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cookies et stockage local");
  await page.goto("/mentions-legales");
  await expect(page.getByText("non affilié", { exact: false }).first()).toBeVisible();
  await page.goto("/");
  await page.getByTestId("pick-CSP").click();
  await page.goto("/statistiques");
  page.on("dialog", (d) => d.accept());
  await page.getByTestId("reset-progress").click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("civique-prepa:v1")!));
  expect(saved.exam).toBeNull();
});

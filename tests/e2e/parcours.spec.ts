import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });

test("entraînement : répondre, voir la correction complète, passer à la suivante", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Carte de résident" })).toBeVisible();
  await page.getByTestId("start-practice").click();
  const choices = page.getByTestId("choice");
  await expect(choices).toHaveCount(4);
  await choices.first().click();
  const status = page.getByRole("status");
  await expect(status).toContainText("Bonne réponse");
  await expect(status).toContainText("Pourquoi ?");
  await expect(status).toContainText("Astuce mémoire");
  const firstText = await page.locator("h2").first().innerText();
  await page.getByTestId("next").click();
  await expect(page.locator("h2").first()).not.toHaveText(firstText);
});

test("changement de mention et parcours complet avec compteur officiel", async ({ page }) => {
  await page.goto("/parcours");
  await page.getByLabel("Mention d'examen").selectOption("NAT");
  await expect(page.getByRole("heading", { name: /Naturalisation/ })).toBeVisible();
  await expect(page.getByTestId("browse-progress")).toContainText("/ 243 questions de connaissance révisées");
});

test("examen blanc : 40 questions, chronomètre, fin anticipée et verdict", async ({ page }) => {
  await page.goto("/examen");
  await page.getByTestId("start-exam").click();
  await expect(page.getByTestId("timer")).toContainText(/4[45]:\d\d/);
  await expect(page.getByText("Question 1 / 40")).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.getByTestId("exam-choice").first().click();
    await page.getByTestId("exam-next").click();
  }
  await expect(page.getByText("Question 4 / 40")).toBeVisible();
  await page.getByRole("button", { name: "← Précédente" }).click();
  await expect(page.getByText("Question 3 / 40")).toBeVisible();
  await page.getByTestId("exam-finish").click();
  await page.getByTestId("exam-confirm").click();
  await expect(page.getByTestId("exam-verdict")).toHaveText("NON RÉUSSI");
  await expect(page.getByTestId("exam-score")).toContainText("/ 40");
  await expect(page.getByText("Corrections détaillées")).toBeVisible();
});

test("les mises en situation sont clairement signalées comme non officielles", async ({ page }) => {
  await page.goto("/entrainement?mode=situations");
  await expect(page.getByText(/exercice reconstitué \(non officiel\)/)).toBeVisible();
});

test("pages Apprendre, Sources et Retours accessibles", async ({ page }) => {
  await page.goto("/apprendre/frise");
  await expect(page.getByText("1958").first()).toBeVisible();
  await page.goto("/sources");
  await expect(page.getByText("Listes officielles importées")).toBeVisible();
  await page.goto("/retours");
  await expect(page.getByText(/ne sont pas des questions officielles/)).toBeVisible();
  await page.getByLabel(/Sujet ou type de question/).fill("Mise en situation sur la laïcité au travail");
  await page.getByRole("button", { name: "Envoyer pour modération" }).click();
  await expect(page.getByText(/visible après modération/)).toBeVisible();
});

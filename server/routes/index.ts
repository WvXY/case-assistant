import { Router } from "express";
import { apiKeyRouter } from "./apiKey";
import { quickEmailRouter } from "./quickEmail";
import { chatRouter } from "./chat";
import { draftRewriteRouter } from "./draftRewrite";
import { closingCaseRouter } from "./closingCase";
import { escalationRouter } from "./escalation";
import { factCheckRouter } from "./factCheck";
import { aiWritingRouter } from "./aiWriting";
import { caseAnalysisRouter } from "./caseAnalysis";
import { templatesRouter } from "./templates";
import { skillsRouter } from "./skills";
import { timeConverterRouter } from "./timeConverter";

/** All /api/gemini routes, one router per feature. */
export const geminiRouter = Router();

for (const router of [
  apiKeyRouter,
  caseAnalysisRouter,
  templatesRouter,
  skillsRouter,
  timeConverterRouter,
  quickEmailRouter,
  chatRouter,
  draftRewriteRouter,
  closingCaseRouter,
  escalationRouter,
  factCheckRouter,
  aiWritingRouter,
]) {
  geminiRouter.use(router);
}

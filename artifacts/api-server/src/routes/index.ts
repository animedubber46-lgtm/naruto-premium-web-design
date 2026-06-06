import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import adminStatsRouter from "./adminStats.js";
import adminUsersRouter from "./adminUsers.js";
import adminAnimeRouter from "./adminAnime.js";
import adminSolveLinksRouter from "./adminSolveLinks.js";
import animeRouter from "./anime.js";
import userRouter from "./userRoutes.js";
import solveLinksRouter from "./solveLinks.js";
import storageRouter from "./storage.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/admin", adminStatsRouter);
router.use("/admin/users", adminUsersRouter);
router.use("/admin/anime", adminAnimeRouter);
router.use("/admin/solve-links", adminSolveLinksRouter);
router.use("/anime", animeRouter);
router.use("/user", userRouter);
router.use("/solve-links", solveLinksRouter);
router.use("/storage", storageRouter);

export default router;

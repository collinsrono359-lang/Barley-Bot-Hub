import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import dashboardRouter from "./dashboard.js";
import authRouter from "./auth.js";

const router: IRouter = Router();

router.use(authRouter);
router.use(dashboardRouter);
router.use(healthRouter);

export default router;

import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import pricesRouter from "./prices";
import barterRouter from "./barter";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(pricesRouter);
router.use(barterRouter);
router.use(dashboardRouter);

export default router;

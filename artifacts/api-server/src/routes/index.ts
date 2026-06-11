import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import hrRouter from "./hr";
import customersRouter from "./customers";
import emisRouter from "./emis";
import agentsRouter from "./agents";
import collectionsRouter from "./collections";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import paymentMethodsRouter from "./payment-methods";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(hrRouter);
router.use(customersRouter);
router.use(emisRouter);
router.use(agentsRouter);
router.use(collectionsRouter);
router.use(dashboardRouter);
router.use(reportsRouter);
router.use(paymentMethodsRouter);

export default router;

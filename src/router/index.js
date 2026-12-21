// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";
import Login from "@/components/Auth/Login.vue";
import Register from "@/components/Auth/Register.vue";
import Landing from "@/components/Landing/Index.vue";
import GenerateProduct from "@/components/GenerateProduct/Index.vue";
import ProductIdeaHistory from "@/components/GenerateProduct/ProductIdeaHistory.vue";

const routes = [
  { path: "/", name: "Landing", component: Landing },
  { path: "/login", name: "Login", component: Login, meta: { title: "Sign in" } },
  { path: "/register", name: "Register", component: Register, meta: { title: "Create account" } },
  { path: "/product-gen", name: "Generate Product", component: GenerateProduct, meta: { title: "Generate" } },
  { path: "/history", name: "History", component: ProductIdeaHistory, meta: { title: "Idea history" } },
  { path: "/:pathMatch(.*)*", redirect: "/" },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem("token");

  if ((to.name == "Login" || to.name == "Register") && token) {
    next({ name: "Generate Product" });
  } else if ((to.name == "Generate Product" || to.name == "History") && !token) {
    next({ name: "Login" });
  } else {
    next();
  }
});

router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} · innoBAT.ai`
    : "innoBAT.ai · AI product idea generator";
});

export default router;

<template>
  <div class="mx-auto w-full max-w-[400px] py-12 md:py-16">
    <div class="mb-8">
      <h1 class="text-[1.75rem] font-semibold tracking-[-0.02em] text-ink">
        Welcome back
      </h1>
      <p class="mt-1 text-[15px] text-ink-muted">
        Sign in to generate and save product ideas.
      </p>
    </div>

    <n-alert v-if="expired" type="info" :bordered="false" class="mb-6">
      Your session has expired. Please sign in again.
    </n-alert>

    <n-form ref="formRef" :model="formValue" :rules="rules" class="w-full">
      <n-form-item label="Email" path="email">
        <n-input
          v-model:value="formValue.email"
          placeholder="you@example.com"
          :input-props="{ type: 'email', autocomplete: 'email' }"
        />
      </n-form-item>
      <n-form-item label="Password" path="password">
        <n-input
          v-model:value="formValue.password"
          type="password"
          show-password-on="click"
          placeholder="Your password"
          :input-props="{ autocomplete: 'current-password' }"
          @keyup.enter="login"
        />
      </n-form-item>
    </n-form>

    <n-alert v-if="errorText" type="error" :bordered="false" class="mb-4">
      {{ errorText }}
    </n-alert>

    <n-button type="primary" size="large" block :loading="loading" @click="login">
      Sign in
    </n-button>

    <button
      class="mt-3 w-full text-center text-sm font-medium text-accent hover:underline"
      @click="useDemo"
    >
      Use the demo account
    </button>

    <p class="mt-6 text-center text-sm text-ink-muted">
      Don't have an account?
      <router-link to="/register" class="font-medium text-accent hover:underline"
        >Create one</router-link
      >
    </p>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRoute } from "vue-router";
import axios, { errorMessage } from "@/utils/axios.js";
import { NFormItem, NForm, NInput, NButton, NAlert } from "naive-ui";
import useNavigateTo from "../../utils/router";

const navigateTo = useNavigateTo();
const route = useRoute();

const DEMO = { email: "tester@gmail.com", password: "password" };
const formValue = ref(route.query.demo ? { ...DEMO } : { email: "", password: "" });
const expired = !!route.query.expired;

const formRef = ref(null);
const loading = ref(false);
const errorText = ref("");

const useDemo = () => {
  formValue.value = { ...DEMO };
  errorText.value = "";
};

const login = () => {
  if (loading.value) return;
  formRef.value.validate(async (errors) => {
    if (errors) return;
    loading.value = true;
    errorText.value = "";
    try {
      const response = await axios.post("/api/login", formValue.value);
      localStorage.setItem("token", response.data.data.token);
      localStorage.setItem("name", response.data.data.name);
      localStorage.setItem("email", formValue.value.email.trim().toLowerCase());
      navigateTo("/product-gen");
    } catch (err) {
      errorText.value =
        err.response?.status === 401 ? "Incorrect email or password." : errorMessage(err);
    } finally {
      loading.value = false;
    }
  }).catch(() => {});
};

const rules = {
  email: { required: true, message: "Enter your email.", trigger: "blur" },
  password: { required: true, message: "Enter your password.", trigger: "blur" },
};
</script>

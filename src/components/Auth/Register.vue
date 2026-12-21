<template>
  <div class="mx-auto w-full max-w-[400px] py-12 md:py-16">
    <div class="mb-8">
      <h1 class="text-[1.75rem] font-semibold tracking-[-0.02em] text-ink">
        Create your account
      </h1>
      <p class="mt-1 text-[15px] text-ink-muted">
        Generate, save and refine product ideas. It takes a few seconds.
      </p>
    </div>

    <n-form ref="formRef" :model="formValue" :rules="rules" class="w-full">
      <n-form-item label="Name" path="name">
        <n-input
          v-model:value="formValue.name"
          placeholder="Your name"
          :input-props="{ autocomplete: 'name' }"
        />
      </n-form-item>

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
          placeholder="At least 8 characters"
          :input-props="{ autocomplete: 'new-password' }"
        />
      </n-form-item>

      <n-form-item label="Confirm password" path="c_password">
        <n-input
          v-model:value="formValue.c_password"
          type="password"
          show-password-on="click"
          placeholder="Re-enter your password"
          :input-props="{ autocomplete: 'new-password' }"
          @keyup.enter="register"
        />
      </n-form-item>
    </n-form>

    <n-alert v-if="errorText" type="error" :bordered="false" class="mb-4">
      {{ errorText }}
      <router-link
        v-if="emailTaken"
        to="/login"
        class="font-medium text-accent hover:underline"
        >Sign in instead</router-link
      >
    </n-alert>

    <n-button type="primary" size="large" block :loading="loading" @click="register">
      Create account
    </n-button>

    <p class="mt-6 text-center text-sm text-ink-muted">
      Already have an account?
      <router-link to="/login" class="font-medium text-accent hover:underline"
        >Sign in</router-link
      >
    </p>
  </div>
</template>

<script setup>
import { ref } from "vue";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";
import { NFormItem, NForm, NInput, NButton, NAlert } from "naive-ui";
import useNavigateTo from "../../utils/router";

const navigateTo = useNavigateTo();

const formValue = ref({ name: "", email: "", password: "", c_password: "" });
const formRef = ref(null);
const loading = ref(false);
const errorText = ref("");
const emailTaken = ref(false);

const register = () => {
  if (loading.value) return;
  formRef.value.validate(async (errors) => {
    if (errors) return;
    loading.value = true;
    errorText.value = "";
    emailTaken.value = false;
    try {
      const response = await axios.post("/api/register", formValue.value);
      const { token, name } = response.data.data;
      localStorage.setItem("token", token);
      localStorage.setItem("name", name);
      localStorage.setItem("email", formValue.value.email.trim().toLowerCase());
      message.success(`Welcome, ${name}. Your account is ready.`);
      navigateTo("/product-gen");
    } catch (err) {
      emailTaken.value = err.response?.status === 409;
      errorText.value = emailTaken.value
        ? "An account with this email already exists."
        : errorMessage(err);
    } finally {
      loading.value = false;
    }
  }).catch(() => {});
};

const rules = {
  name: { required: true, message: "Enter your name.", trigger: "blur" },
  email: {
    required: true,
    trigger: "blur",
    validator: (rule, value) => {
      const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      return emailPattern.test(value) ? true : new Error("Enter a valid email address.");
    },
  },
  password: {
    required: true,
    trigger: "blur",
    validator: (rule, value) =>
      value.length >= 8 ? true : new Error("Password must be at least 8 characters."),
  },
  c_password: {
    required: true,
    trigger: "blur",
    validator: (rule, value) =>
      value === formValue.value.password ? true : new Error("Passwords don't match."),
  },
};
</script>

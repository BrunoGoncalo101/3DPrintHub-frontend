import { post } from "./API.js";

export async function login(email, password) {
  const dados = await post("/auth/login", { email, password });
  if (!dados?.token)
    throw new Error("A resposta do servidor não trouxe o token.");
  // A API devolve { token, tokenType, expiresIn, user }; o perfil vem em user.role
  return { token: dados.token, perfil: dados.user?.role ?? null };
}

export async function registar({ nome, email, password, termos }) {
  return post("/auth/register", { 
    name: nome,
    email,
    password,
    acceptedTerms: termos,
  });
}

// POST /auth/forgot-password
// A API responde sempre com a mesma mensagem, exista ou não a conta
// (assim ninguém descobre que emails estão registados).
export async function pedirRecuperacao(email) {
  return post("/auth/forgot-password", { email });
}

// POST /auth/reset-password
// O token vem no link enviado por email (…/reset-password?token=...)
export async function redefinirPassword(token, novaPassword) {
  return post("/auth/reset-password", { token, newPassword: novaPassword });
}

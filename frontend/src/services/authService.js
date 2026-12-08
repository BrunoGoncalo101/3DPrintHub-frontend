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
